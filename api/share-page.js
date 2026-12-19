/**
 * Link previews for blog articles and events (WhatsApp, Facebook, X, Telegram…).
 *
 * Those apps read the page's HTML without running JavaScript, so a shared /blog/:slug link used to
 * show the site logo and title. Vercel sends /blog/:slug and /events/:slug here; this adds the
 * article's own title, summary and cover photo to the normal page shell (spa.html), and the app
 * loads in the browser exactly as before. If anything fails, the plain shell is served.
 */
const SITE = 'https://www.globalflameministry.org';
const API = (process.env.VITE_API_BASE_URL || 'https://global-flame-ministry-api-76b7d6e7f41a.herokuapp.com').replace(/\/+$/, '');
const DEFAULT_IMAGE = `${SITE}/og-image.jpg`;
const SLUG = /^[a-z0-9][a-z0-9-]{0,200}$/i;

const escapeHtml = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const clip = (s, n) => {
  const flat = String(s ?? '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  return flat.length > n ? `${flat.slice(0, n - 1).trimEnd()}…` : flat;
};

/** Cloudinary images resized for previews (1200×630 JPEG); other https images as they are. */
export function previewImage(url) {
  if (!url || !/^https:\/\//i.test(url)) return DEFAULT_IMAGE;
  const m = url.match(/^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.+)$/i);
  return m ? `${m[1]}c_fill,g_auto,w_1200,h_630,f_jpg,q_auto/${m[2]}` : url;
}

async function fetchJson(url, ms = 2500) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { accept: 'application/json' } });
    if (!res.ok) return null;
    const body = await res.json();
    return body?.data ?? null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function loadMeta(kind, slug) {
  if (kind === 'blog') {
    const p = await fetchJson(`${API}/api/blog/${encodeURIComponent(slug)}`);
    if (!p?.title) return null;
    return {
      title: `${p.title} | Global Flame Ministry`,
      description: clip(p.excerpt || (p.conferenceTheme ? `Theme: ${p.conferenceTheme}` : ''), 200) || 'An article from Global Flame Ministry.',
      image: previewImage(p.coverImageUrl),
      url: `${SITE}/blog/${p.slug || slug}`,
      type: 'article',
    };
  }
  if (kind === 'events') {
    const e = await fetchJson(`${API}/api/ministry/events/${encodeURIComponent(slug)}`);
    if (!e?.title) return null;
    return {
      title: `${e.title} | Global Flame Ministry`,
      description: clip(e.conferenceTheme ? `Theme: ${e.conferenceTheme}. ${e.description ?? ''}` : e.description, 200) || 'An event at Global Flame Ministry.',
      image: previewImage(e.imageUrl),
      url: `${SITE}/events/${e.slug || slug}`,
      type: 'website',
    };
  }
  return null;
}

export function injectMeta(html, m) {
  const t = escapeHtml(m.title), d = escapeHtml(m.description), i = escapeHtml(m.image), u = escapeHtml(m.url);
  const tags = [
    `<meta name="description" content="${d}">`,
    `<link rel="canonical" href="${u}">`,
    `<meta property="og:title" content="${t}">`,
    `<meta property="og:description" content="${d}">`,
    `<meta property="og:image" content="${i}">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta property="og:url" content="${u}">`,
    `<meta property="og:type" content="${m.type}">`,
    `<meta property="og:site_name" content="Global Flame Ministry">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${t}">`,
    `<meta name="twitter:description" content="${d}">`,
    `<meta name="twitter:image" content="${i}">`,
  ].join('\n    ');
  const withTitle = html.replace(/<title>[^<]*<\/title>/i, `<title>${t}</title>`);
  return withTitle.replace(/<\/head>/i, `    ${tags}\n  </head>`);
}

export default async function handler(req, res) {
  const kind = String(req.query.kind || '');
  const slug = String(req.query.slug || '');
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'www.globalflameministry.org';
  const proto = req.headers['x-forwarded-proto'] || 'https';

  let shell;
  try {
    const r = await fetch(`${proto}://${host}/spa.html`);
    shell = await r.text();
  } catch {
    res.statusCode = 302;
    res.setHeader('Location', '/');
    return res.end();
  }

  let html = shell;
  if ((kind === 'blog' || kind === 'events') && SLUG.test(slug)) {
    const meta = await loadMeta(kind, slug);
    if (meta) html = injectMeta(shell, meta);
  }

  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  // Edge cache: an edited title or cover shows in new previews within 5 minutes.
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300, stale-while-revalidate=86400');
  res.end(html);
}
