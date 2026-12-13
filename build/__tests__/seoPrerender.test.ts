import { afterEach, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { collectPages, fileForPath, prerender, render404, renderPage, sitemapXml } from '../seoPrerender';

const TEMPLATE = `<!doctype html><html><head><meta charset="UTF-8" /><title>Global Flame Ministry</title><script type="module" src="/assets/index.js"></script></head><body><div id="root"></div></body></html>`;

const ok = (data: unknown) => new Response(JSON.stringify({ isSuccess: true, data }), { status: 200 });
const paged = (items: unknown[]) => ok({ items, totalCount: items.length, pageNumber: 1, pageSize: 100, totalPages: 1 });

function fakeApi(url: string): Response {
  if (url.includes('/api/ministry/sermons')) return paged([{ slug: 'fire', title: 'Fire', speaker: 'Apostle', videoUrl: 'https://youtu.be/abcdefghijk', sermonDate: '2026-12-05' }, { slug: '../evil', title: 'Evil' }]);
  if (url.includes('/api/ministry/events')) return paged([{ slug: 'camp', title: 'Camp', startDate: '2027-01-02T16:00:00Z', location: 'Hall' }]);
  if (url.includes('/api/blog')) return paged([{ slug: 'hello', title: 'Hello', excerpt: 'Hi', createdOn: '2026-11-01T10:00:00Z' }]);
  if (url.includes('/api/ministry/ministries')) return paged([{ slug: 'youth-ministry', name: 'Youth', shortDescription: 'Young people' }]);
  if (url.includes('/api/media/clips')) return ok([{ slug: 'clip-a', title: 'A', url: 'https://youtu.be/abcdefghijk', hasWriteUp: true }, { slug: 'clip-b', url: 'x', hasWriteUp: false }]);
  return new Response('nope', { status: 404 });
}

afterEach(() => vi.unstubAllGlobals());

describe('seo prerender (SEO-001/003/004/005)', () => {
  it('collects static pages plus published content, skipping unsafe slugs and clips without a write-up', async () => {
    vi.stubGlobal('fetch', vi.fn(async (u: string) => fakeApi(u)));
    const { pages, warnings } = await collectPages({ apiBase: 'http://api.test' });
    const paths = pages.map((p) => p.meta.path);
    expect(paths).toEqual(expect.arrayContaining(['/', '/about', '/sermons/fire', '/events/camp', '/blog/hello', '/ministries/youth-ministry', '/clips/clip-a']));
    expect(paths).not.toContain('/clips/clip-b');
    expect(paths.some((p) => p.includes('evil'))).toBe(false);
    expect(warnings.some((w) => w.includes('unusual slug'))).toBe(true);
  });

  it('still produces the static pages when the API is down, with a warning and no throw', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('ECONNREFUSED'); }));
    const { pages, warnings } = await collectPages({ apiBase: 'http://api.test', timeoutMs: 50 });
    expect(pages.length).toBeGreaterThan(20);
    expect(pages.every((p) => !p.meta.path.startsWith('/sermons/'))).toBe(true);
    expect(warnings.filter((w) => w.includes('ECONNREFUSED')).length).toBe(5);
  });

  it('writes the page head before the app script and a noscript summary', () => {
    const html = renderPage(TEMPLATE, { meta: { title: 'Fire', description: 'A sermon', path: '/sermons/fire' }, details: ['Apostle · 5 December 2026'] });
    expect(html).toContain('<title data-rh="true">Fire | Global Flame Ministry</title>');
    expect(html).toContain('<link data-rh="true" rel="canonical" href="https://www.globalflameministry.org/sermons/fire">');
    expect(html).toContain('"@type":"Church"');
    expect(html.indexOf('rel="canonical"')).toBeLessThan(html.indexOf('/assets/index.js'));
    expect(html).toContain('<noscript><main><h1>Fire</h1><p>A sermon</p><p>Apostle · 5 December 2026</p>');
    expect(html.match(/<title/g)).toHaveLength(1);
  });

  it('makes a noindex 404 page', () => {
    const html = render404(TEMPLATE);
    expect(html).toContain('Page not found | Global Flame Ministry');
    expect(html).toContain('content="noindex"');
    expect(html).not.toContain('rel="canonical"');
  });

  it('lists canonical www URLs once each in the sitemap', () => {
    const xml = sitemapXml([
      { meta: { title: 'a', description: '', path: '/' } },
      { meta: { title: 'b', description: '', path: '/sermons/fire' }, lastmod: '2026-12-05' },
      { meta: { title: 'b', description: '', path: '/sermons/fire/' } },
      { meta: { title: 'c', description: '', path: '/hidden', noindex: true } },
    ]);
    expect(xml).toContain('<loc>https://www.globalflameministry.org/</loc>');
    expect(xml.match(/sermons\/fire/g)).toHaveLength(1);
    expect(xml).toContain('<lastmod>2026-12-05</lastmod>');
    expect(xml).not.toContain('/hidden');
  });

  it('never writes outside dist', () => {
    expect(() => fileForPath('/tmp/dist', '/../../etc/passwd')).toThrow();
    expect(fileForPath('/tmp/dist', '/about')).toBe(path.resolve('/tmp/dist', 'about', 'index.html'));
  });

  it('writes files end to end: pages, spa shell, 404 and sitemap', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gfm-prerender-'));
    fs.writeFileSync(path.join(dir, 'index.html'), TEMPLATE);
    vi.stubGlobal('fetch', vi.fn(async (u: string) => fakeApi(u)));
    const res = await prerender(dir, { apiBase: 'http://api.test', log: () => {}, warn: () => {} });
    expect(res.pages).toBeGreaterThan(30);
    expect(fs.readFileSync(path.join(dir, 'spa.html'), 'utf8')).toBe(TEMPLATE);
    expect(fs.readFileSync(path.join(dir, 'sermons', 'fire', 'index.html'), 'utf8')).toContain('"@type":"VideoObject"');
    expect(fs.readFileSync(path.join(dir, 'events', 'camp', 'index.html'), 'utf8')).toContain('"@type":"Event"');
    expect(fs.readFileSync(path.join(dir, 'index.html'), 'utf8')).toContain('href="https://www.globalflameministry.org/"');
    expect(fs.existsSync(path.join(dir, '404.html'))).toBe(true);
    expect(fs.readFileSync(path.join(dir, 'sitemap.xml'), 'utf8')).toContain('/blog/hello');
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
