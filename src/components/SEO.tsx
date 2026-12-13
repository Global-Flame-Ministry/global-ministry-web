import { Helmet } from 'react-helmet-async';
import { useLocation } from 'react-router-dom';
import { fullTitle, normalizePath } from '../seo/site';
import { resolveHead, staticPageMeta, type JsonLd, type PageMeta } from '../seo/meta';
import { jsonForScript } from '../seo/headHtml';

interface SEOProps {
  /** A fixed page from src/seo/pages.ts, e.g. "/about". */
  page?: string;
  title?: string;
  description?: string;
  image?: string;
  /** Site path for the canonical URL; defaults to the current path (SEO-002). */
  path?: string;
  type?: PageMeta['type'];
  noindex?: boolean;
  jsonLd?: JsonLd[];
}

/**
 * Page head: title, description, canonical and og:url (from the path, always on www), Open Graph and
 * Twitter tags, and JSON-LD (the Church on every page plus the page's own). The build writes the same
 * tags into each public page's HTML (see vite.config.ts), so they are there before JavaScript runs.
 */
const SEO: React.FC<SEOProps> = ({ page, title, description, image, path, type, noindex, jsonLd }) => {
  const { pathname } = useLocation();
  const base = page ? staticPageMeta(page) : undefined;
  const meta: PageMeta = {
    title: title ?? base?.title ?? 'Global Flame Ministry',
    description: description ?? base?.description ?? '',
    path: normalizePath(path ?? page ?? pathname),
    image: image ?? base?.image,
    type,
    noindex,
    jsonLd,
  };
  const h = resolveHead(meta, fullTitle);

  return (
    <Helmet>
      <title>{h.title}</title>
      <meta name="description" content={h.description} />
      <meta name="robots" content={h.robots} />
      <link rel="canonical" href={h.canonical} />

      {/* Open Graph (Facebook, WhatsApp, LinkedIn) */}
      <meta property="og:title" content={h.title} />
      <meta property="og:description" content={h.description} />
      <meta property="og:image" content={h.image} />
      <meta property="og:url" content={h.canonical} />
      <meta property="og:type" content={h.type} />
      <meta property="og:site_name" content="Global Flame Ministry" />
      <meta property="og:locale" content="en_NG" />

      {/* Twitter Card */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={h.title} />
      <meta name="twitter:description" content={h.description} />
      <meta name="twitter:image" content={h.image} />

      {/* Structured data (JSON-LD) */}
      {h.jsonLd.map((d, i) => (
        <script key={i} type="application/ld+json">{jsonForScript(d)}</script>
      ))}
    </Helmet>
  );
};

export default SEO;
