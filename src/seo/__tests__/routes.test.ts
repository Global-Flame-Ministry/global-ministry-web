import { describe, expect, it } from 'vitest';
import appSource from '../../App.tsx?raw';
import vercelJson from '../../../vercel.json?raw';
import { STATIC_PAGES } from '../pages';

// SEO-004: with no catch-all rewrite, every route must be prerendered (STATIC_PAGES), sent to the app
// shell by a vercel.json rewrite, or it would 404 in production. This keeps App.tsx and vercel.json in step.
const rewrites = (JSON.parse(vercelJson) as { rewrites: { source: string }[] }).rewrites.map((r) => r.source);
const toRegex = (source: string) => new RegExp('^' + source.replace(/\/:\w+\*/g, '(?:/.*)?').replace(/:\w+/g, '[^/]+') + '$');

function appRoutes(): string[] {
  // Line-based: a "<Route ...>" line ending in ">" but not "/>" opens a nested block; "</Route>" closes it.
  const routes: string[] = [];
  const parents: string[] = [];
  for (const raw of appSource.split(/\r?\n/)) {
    const line = raw.trim();
    if (line === '</Route>') { parents.pop(); continue; }
    if (!line.startsWith('<Route')) continue;
    const parent = parents[parents.length - 1] ?? '';
    const pathAttr = line.match(/\bpath="([^"]+)"/)?.[1];
    const full = pathAttr === undefined ? parent : pathAttr.startsWith('/') || pathAttr === '*' ? pathAttr : `${parent}/${pathAttr}`;
    if (pathAttr !== undefined || /\bindex\b/.test(line)) routes.push(full || '/');
    if (line.endsWith('>') && !line.endsWith('/>')) parents.push(full);
  }
  return [...new Set(routes)];
}

describe('routes vs prerendered pages and rewrites (SEO-004)', () => {
  const routes = appRoutes();

  it('finds the app routes', () => {
    expect(routes).toContain('/sermons/:slug');
    expect(routes).toContain('/youth/about');
    expect(routes.some((r) => r.startsWith('/admin/'))).toBe(true);
  });

  it.each(routes.filter((r) => r !== '*'))('%s is prerendered or rewritten to the app shell', (route) => {
    const sample = route.replace(/:\w+/g, 'sample-slug');
    const covered = sample in STATIC_PAGES || rewrites.some((src) => toRegex(src).test(sample));
    expect(covered).toBe(true);
  });

  it('only prerenders pages that exist', () => {
    for (const p of Object.keys(STATIC_PAGES)) expect(routes).toContain(p);
  });
});
