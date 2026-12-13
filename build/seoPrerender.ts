/**
 * SEO-001 / SEO-003 / SEO-004 / SEO-005: build-time HTML for every public page.
 *
 * After Vite writes dist/, this writes one HTML file per public route (dist/<path>/index.html) whose
 * <head> already holds that page's title, description, canonical, Open Graph/Twitter tags and JSON-LD,
 * plus a <noscript> summary, so search engines and WhatsApp/Facebook previews get real content without
 * running JavaScript. The React app still boots from the same bundle and takes over (react-helmet-async
 * replaces the data-rh tags), so nothing changes for visitors.
 *
 * Also writes:
 *  - spa.html: the plain app shell, served by vercel.json rewrites for client-only routes (login,
 *    dashboard, admin…) and for content published after the build;
 *  - 404.html: branded, noindex; Vercel serves it with HTTP 404 for unknown URLs;
 *  - sitemap.xml: static pages + published sermons, events, blog posts, ministries and clips.
 *
 * Dynamic pages come from the public API (plain GET requests). If the API can't be reached, the
 * static pages, 404 and a static-only sitemap are still written and a warning is logged: the build
 * never fails because of this step.
 */
import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';
import { STATIC_PAGES } from '../src/seo/pages';
import { canonicalUrl, fullTitle, SITE_NAME } from '../src/seo/site';
import {
  blogMeta, clipMeta, eventMeta, ministryMeta, resolveHead, sermonMeta, staticPageMeta,
  type BlogLike, type ClipLike, type EventLike, type MinistryLike, type PageMeta, type SermonLike,
} from '../src/seo/meta';
import { escapeHtml, headHtml } from '../src/seo/headHtml';
import { getClipPoster } from '../src/utils/clipPoster';

export interface SeoPrerenderOptions {
  /** API origin, e.g. https://…herokuapp.com. Empty: static pages only. */
  apiBase?: string;
  /** Per-request timeout. */
  timeoutMs?: number;
  log?: (msg: string) => void;
  warn?: (msg: string) => void;
}

export interface PrerenderPage {
  meta: PageMeta;
  /** Extra noscript lines (already plain text). */
  details?: string[];
  lastmod?: string | null;
}

interface Paged<T> { items: T[]; totalPages?: number; totalCount?: number; pageSize?: number }

const SAFE_SLUG = /^[A-Za-z0-9][A-Za-z0-9._~-]*$/;
const TITLE_PLACEHOLDER = /<title>[^<]*<\/title>/;

const lagos = (iso?: string | null, withTime = false): string => {
  if (!iso) return '';
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Lagos', day: 'numeric', month: 'long', year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  }).format(d);
};

async function getJson<T>(url: string, timeoutMs: number): Promise<T> {
  const res = await fetch(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(timeoutMs) });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  const body = (await res.json()) as { data?: T };
  if (body?.data === undefined) throw new Error('unexpected response shape');
  return body.data;
}

async function getAllPages<T>(base: string, route: string, timeoutMs: number): Promise<T[]> {
  const all: T[] = [];
  for (let page = 1; page <= 50; page++) {
    const sep = route.includes('?') ? '&' : '?';
    const data = await getJson<Paged<T>>(`${base}${route}${sep}pageNumber=${page}&pageSize=100`, timeoutMs);
    all.push(...(data.items ?? []));
    const totalPages = data.totalPages ?? Math.ceil((data.totalCount ?? 0) / (data.pageSize || 100));
    if (page >= totalPages || (data.items ?? []).length === 0) break;
  }
  return all;
}

/** Collects every public page. Failures of one source don't stop the others. */
export async function collectPages(opts: SeoPrerenderOptions): Promise<{ pages: PrerenderPage[]; warnings: string[] }> {
  const warnings: string[] = [];
  const pages: PrerenderPage[] = Object.keys(STATIC_PAGES).map((p) => ({ meta: staticPageMeta(p) }));
  const base = (opts.apiBase ?? '').replace(/\/+$/, '');
  if (!base) {
    warnings.push('No API URL set (VITE_API_BASE_URL); sitemap and prerender cover static pages only.');
    return { pages, warnings };
  }
  const t = opts.timeoutMs ?? 10000;
  const safe = <T extends { slug?: string | null }>(items: T[], kind: string) =>
    items.filter((i) => {
      const ok = !!i.slug && SAFE_SLUG.test(i.slug);
      if (!ok && i.slug) warnings.push(`Skipped ${kind} with an unusual slug: ${JSON.stringify(i.slug)}`);
      return ok;
    });

  const sources: [string, () => Promise<void>][] = [
    ['sermons', async () => {
      const items = safe(await getAllPages<SermonLike>(base, '/api/ministry/sermons', t), 'sermon');
      for (const s of items) pages.push({
        meta: sermonMeta(s),
        details: [[s.speaker, lagos(s.sermonDate)].filter(Boolean).join(' · ')],
        lastmod: s.sermonDate,
      });
    }],
    ['events', async () => {
      const items = safe(await getAllPages<EventLike & { updatedOn?: string | null; createdOn?: string | null }>(base, '/api/ministry/events', t), 'event');
      for (const e of items) pages.push({
        meta: eventMeta(e),
        details: [[lagos(e.startDate, true), e.location].filter(Boolean).join(' · '), e.isCancelled ? 'This event has been cancelled.' : ''],
        lastmod: e.updatedOn || e.createdOn,
      });
    }],
    ['blog posts', async () => {
      const items = safe(await getAllPages<BlogLike>(base, '/api/blog', t), 'blog post');
      for (const b of items) pages.push({
        meta: blogMeta(b),
        details: [[b.authorName, lagos(b.createdOn)].filter(Boolean).join(' · ')],
        lastmod: b.updatedOn || b.createdOn,
      });
    }],
    ['ministries', async () => {
      const items = safe(await getAllPages<MinistryLike & { updatedOn?: string | null; createdOn?: string | null }>(base, '/api/ministry/ministries', t), 'ministry');
      for (const m of items) pages.push({ meta: ministryMeta(m), lastmod: m.updatedOn || m.createdOn });
    }],
    ['clips', async () => {
      const all = await getJson<(ClipLike & { hasWriteUp?: boolean; isActive?: boolean; updatedAt?: string | null })[]>(`${base}/api/media/clips`, t);
      // A clip has its own page only when it has a write-up (same rule as the Clips page).
      const items = safe(all.filter((c) => c.hasWriteUp), 'clip') as (ClipLike & { slug: string; updatedAt?: string | null })[];
      for (const c of items) pages.push({ meta: clipMeta(c, getClipPoster(c.url)), lastmod: c.updatedAt || c.createdOn });
    }],
  ];

  await Promise.all(sources.map(async ([name, run]) => {
    try { await run(); } catch (err) {
      warnings.push(`Could not load ${name} from the API (${(err as Error).message}); their pages use the app shell until the next build.`);
    }
  }));
  return { pages, warnings };
}

const NAV = [['/', 'Home'], ['/sermons', 'Sermons'], ['/events', 'Events'], ['/ministries', 'Ministries'], ['/blog', 'Blog'], ['/plan-your-visit', 'Plan your visit'], ['/contact', 'Contact']];

function noscriptHtml(h1: string, description: string, details: string[] = []): string {
  const lines = details.filter(Boolean).map((d) => `<p>${escapeHtml(d)}</p>`).join('');
  const nav = NAV.map(([href, label]) => `<a href="${href}">${label}</a>`).join(' · ');
  return `<noscript><main><h1>${escapeHtml(h1)}</h1><p>${escapeHtml(description)}</p>${lines}<nav>${nav}</nav></main></noscript>`;
}

/** The page's HTML from the built index.html (the app shell). */
export function renderPage(template: string, page: PrerenderPage): string {
  const h = resolveHead(page.meta, fullTitle);
  if (!TITLE_PLACEHOLDER.test(template)) throw new Error('index.html needs a <title> to replace');
  return template
    .replace(TITLE_PLACEHOLDER, headHtml(h))
    .replace('<div id="root"></div>', `<div id="root"></div>\n    ${noscriptHtml(page.meta.title, h.description, page.details)}`);
}

export function render404(template: string): string {
  const head = [
    `<title data-rh="true">Page not found | ${SITE_NAME}</title>`,
    '<meta data-rh="true" name="robots" content="noindex">',
    `<meta data-rh="true" name="description" content="This page doesn't exist. Find sermons, events and more on the Global Flame Ministry website.">`,
  ].join('\n    ');
  return template
    .replace(TITLE_PLACEHOLDER, head)
    .replace('<div id="root"></div>', `<div id="root"></div>\n    ${noscriptHtml('Page not found', "Sorry, we couldn't find that page.")}`);
}

export function sitemapXml(pages: PrerenderPage[]): string {
  const seen = new Set<string>();
  const urls = pages
    .filter((p) => !p.meta.noindex)
    .map((p) => {
      const loc = canonicalUrl(p.meta.path);
      if (seen.has(loc)) return '';
      seen.add(loc);
      const d = p.lastmod ? new Date(p.lastmod.length === 10 ? `${p.lastmod}T00:00:00Z` : p.lastmod) : null;
      const lastmod = d && !Number.isNaN(d.getTime()) ? `\n    <lastmod>${d.toISOString().slice(0, 10)}</lastmod>` : '';
      return `  <url>\n    <loc>${escapeHtml(loc)}</loc>${lastmod}\n  </url>`;
    })
    .filter(Boolean);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}

/** Output file for a page path ("/" → index.html, "/about" → about/index.html). */
export function fileForPath(outDir: string, pagePath: string): string {
  const rel = pagePath === '/' ? 'index.html' : path.join(...pagePath.split('/').filter(Boolean), 'index.html');
  const file = path.resolve(outDir, rel);
  if (!file.startsWith(path.resolve(outDir) + path.sep)) throw new Error(`refusing to write outside dist: ${pagePath}`);
  return file;
}

export async function prerender(outDir: string, opts: SeoPrerenderOptions): Promise<{ pages: number; warnings: string[] }> {
  const log = opts.log ?? console.log;
  const warn = opts.warn ?? console.warn;
  const template = fs.readFileSync(path.join(outDir, 'index.html'), 'utf8');

  // The plain shell first: index.html is about to become the Home page.
  fs.writeFileSync(path.join(outDir, 'spa.html'), template);
  fs.writeFileSync(path.join(outDir, '404.html'), render404(template));

  const { pages, warnings } = await collectPages(opts);
  let written = 0;
  for (const page of pages) {
    const file = fileForPath(outDir, page.meta.path);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, renderPage(template, page));
    written++;
  }
  fs.writeFileSync(path.join(outDir, 'sitemap.xml'), sitemapXml(pages));
  for (const w of warnings) warn(`[seo-prerender] warning: ${w}`);
  log(`[seo-prerender] wrote ${written} pages, 404.html, spa.html and sitemap.xml (${pages.length} URLs)`);
  return { pages: written, warnings };
}

export function seoPrerender(opts: SeoPrerenderOptions): Plugin {
  let outDir = 'dist';
  return {
    name: 'gfm-seo-prerender',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    async closeBundle() {
      try {
        await prerender(outDir, opts);
      } catch (err) {
        // Never fail the deploy over SEO extras; the app shell still works.
        (opts.warn ?? console.warn)(`[seo-prerender] warning: skipped (${(err as Error).message})`);
      }
    },
  };
}
