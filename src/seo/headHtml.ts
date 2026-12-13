/**
 * SEO-005: the <head> tags for a page as an HTML string, for the build-time prerender.
 * Tags carry data-rh="true", the marker react-helmet-async uses for tags it owns, so when the app
 * starts, <SEO> replaces them instead of adding duplicates.
 */
import type { ResolvedHead } from './meta';

export const escapeHtml = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** JSON for a <script> block: "<" escaped so a value can never close the script tag. */
export const jsonForScript = (data: unknown): string =>
  JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .split(String.fromCharCode(0x2028)).join('\\u2028')
    .split(String.fromCharCode(0x2029)).join('\\u2029');

export function headHtml(h: ResolvedHead): string {
  const a = (s: string) => escapeHtml(s);
  return [
    `<title data-rh="true">${a(h.title)}</title>`,
    `<meta data-rh="true" name="description" content="${a(h.description)}">`,
    `<meta data-rh="true" name="robots" content="${a(h.robots)}">`,
    `<link data-rh="true" rel="canonical" href="${a(h.canonical)}">`,
    `<meta data-rh="true" property="og:title" content="${a(h.title)}">`,
    `<meta data-rh="true" property="og:description" content="${a(h.description)}">`,
    `<meta data-rh="true" property="og:image" content="${a(h.image)}">`,
    `<meta data-rh="true" property="og:url" content="${a(h.canonical)}">`,
    `<meta data-rh="true" property="og:type" content="${a(h.type)}">`,
    `<meta data-rh="true" property="og:site_name" content="Global Flame Ministry">`,
    `<meta data-rh="true" property="og:locale" content="en_NG">`,
    `<meta data-rh="true" name="twitter:card" content="summary_large_image">`,
    `<meta data-rh="true" name="twitter:title" content="${a(h.title)}">`,
    `<meta data-rh="true" name="twitter:description" content="${a(h.description)}">`,
    `<meta data-rh="true" name="twitter:image" content="${a(h.image)}">`,
    ...h.jsonLd.map((d) => `<script data-rh="true" type="application/ld+json">${jsonForScript(d)}</script>`),
  ].join('\n    ');
}
