/**
 * SEO-002 / SEO-003: one source for the site's address, the church's public details and URL helpers.
 * Pure TypeScript (no React, no browser APIs): the runtime <SEO> component and the build-time
 * prerender (vite.config.ts) both use it, so the HTML search engines get and what the app shows agree.
 */

/** Canonical origin: always www (the apex redirects to it). */
export const SITE_URL = 'https://www.globalflameministry.org';
export const SITE_NAME = 'Global Flame Ministry';
export const DEFAULT_DESCRIPTION =
  'Raising a people of power who will manifest the kingdom and the realities of the fullness of Christ through the Spirit.';
/** 1200×630 share image in /public. */
export const DEFAULT_IMAGE = `${SITE_URL}/og-image.jpg`;

/** The church's public details, as shown on the Contact and Plan Your Visit pages. */
export const CHURCH = {
  name: SITE_NAME,
  alternateName: 'GFM',
  streetAddress: 'Zarmaganda, Diye, Off Rayfield Road',
  locality: 'Jos',
  region: 'Plateau State',
  country: 'NG',
  phone: '+2348138163685',
  email: 'info@globalflameministry.org',
  /** Plan Your Visit / footer times (Lagos). */
  services: [
    { name: 'Power Service', day: 'Tuesday', opens: '15:00' },
    { name: 'Morning Glory', day: 'Saturday', opens: '06:30', closes: '08:00' },
    { name: 'Discipleship Class', day: 'Saturday', opens: '08:00' },
    { name: 'Counselling Session', day: 'Thursday', opens: '10:00' },
  ],
  /** Footer links, without tracking parameters. */
  social: [
    'https://www.facebook.com/GlobalFlameMinistry',
    'https://www.instagram.com/globalflamemin',
    'https://www.youtube.com/@globalflame273',
  ],
} as const;

/**
 * Normalises a path for canonical use: no query or hash, no trailing slash (except "/"),
 * collapsed slashes, lower-case scheme/host never included.
 */
export function normalizePath(path: string): string {
  let p = (path || '/').split(/[?#]/)[0];
  if (!p.startsWith('/')) p = `/${p}`;
  p = p.replace(/\/{2,}/g, '/');
  if (p.length > 1) p = p.replace(/\/+$/, '');
  return p || '/';
}

/** The canonical URL for a path on www, e.g. "/about/" → "https://www.globalflameministry.org/about". */
export function canonicalUrl(path: string): string {
  const p = normalizePath(path);
  return p === '/' ? `${SITE_URL}/` : `${SITE_URL}${p}`;
}

/** Makes a site-relative URL absolute (share images must be absolute); leaves absolute URLs alone. */
export function absoluteUrl(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  if (/^https?:\/\//i.test(url)) return url;
  if (url.startsWith('//')) return `https:${url}`;
  return `${SITE_URL}${url.startsWith('/') ? '' : '/'}${url}`;
}

/** "Sermons" → "Sermons | Global Flame Ministry"; the bare site name stays as is. */
export function fullTitle(title?: string | null): string {
  const t = (title ?? '').trim();
  return !t || t === SITE_NAME ? SITE_NAME : `${t} | ${SITE_NAME}`;
}

/** Plain text for meta descriptions: tags stripped, whitespace collapsed, ~160 characters. */
export function metaDescription(text: string | null | undefined, max = 160): string {
  const plain = (text ?? '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  if (plain.length <= max) return plain;
  const cut = plain.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), max - 20)).trimEnd()}…`;
}
