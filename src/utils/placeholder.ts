/**
 * SEO-006: a local stand-in image (inline SVG, no network request) with someone's initials.
 * Replaces the dead via.placeholder.com fallback. Neutral colours; restyle freely in the redesign.
 */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : (parts[0] ?? '?').slice(0, 2);
  return letters.toUpperCase().replace(/[^A-Z0-9]/g, '') || '?';
}

export function initialsPlaceholder(name: string, width = 400, height = 300): string {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">` +
    `<rect width="100%" height="100%" fill="#F0F0F0"/>` +
    `<text x="50%" y="50%" dominant-baseline="central" text-anchor="middle" font-family="system-ui, sans-serif" ` +
    `font-size="${Math.round(Math.min(width, height) / 3)}" font-weight="600" fill="#888888">${initials(name)}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
