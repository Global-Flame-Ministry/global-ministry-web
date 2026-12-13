/**
 * SEO-003 / SEO-005: what each page tells search engines and link previews, built from the same data
 * the page shows. Used by the runtime <SEO> component and by the build-time prerender, so the two agree.
 * Pure TypeScript: no React, no browser APIs.
 */
import { CHURCH, DEFAULT_DESCRIPTION, DEFAULT_IMAGE, SITE_NAME, SITE_URL, absoluteUrl, canonicalUrl, metaDescription } from './site';
import { STATIC_PAGES } from './pages';
import { shareImage } from '../utils/cloudinary';
import { getYouTubeId, youTubeThumbnail } from '../utils/youtube';

export type JsonLd = Record<string, unknown>;

export interface PageMeta {
  /** Page title without the site suffix. */
  title: string;
  description: string;
  /** Site path, e.g. "/sermons/fire"; the canonical and og:url come from it. */
  path: string;
  image?: string;
  type?: 'website' | 'article' | 'video.other' | 'event';
  noindex?: boolean;
  /** Page-specific structured data (the Church block is added to every page). */
  jsonLd?: JsonLd[];
}

// ── Minimal shapes of the API data the builders need (subsets of src/types.ts) ──
export interface SermonLike { slug: string; id?: number; title: string; speaker?: string | null; description?: string | null; imageUrl?: string | null; videoUrl?: string | null; sermonDate?: string | null; series?: string | null }
export interface EventLike { slug: string; title: string; description?: string | null; imageUrl?: string | null; startDate: string; endDate?: string | null; location?: string | null; isCancelled?: boolean }
export interface BlogLike { slug: string; title: string; excerpt?: string | null; coverImageUrl?: string | null; authorName?: string | null; createdOn?: string | null; updatedOn?: string | null }
export interface MinistryLike { slug: string; name: string; shortDescription?: string | null; description?: string | null; coverImageUrl?: string | null }
export interface ClipLike { slug?: string | null; title?: string | null; subtitle?: string | null; url: string; createdOn?: string | null }

const DAYS: Record<string, string> = { Monday: 'Monday', Tuesday: 'Tuesday', Wednesday: 'Wednesday', Thursday: 'Thursday', Friday: 'Friday', Saturday: 'Saturday', Sunday: 'Sunday' };

/** schema.org Church for the ministry (address in Jos, contacts, service times, social profiles). */
export function churchSchema(): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'Church',
    '@id': `${SITE_URL}/#church`,
    name: CHURCH.name,
    alternateName: CHURCH.alternateName,
    url: `${SITE_URL}/`,
    logo: DEFAULT_IMAGE,
    image: DEFAULT_IMAGE,
    description: DEFAULT_DESCRIPTION,
    telephone: CHURCH.phone,
    email: CHURCH.email,
    address: {
      '@type': 'PostalAddress',
      streetAddress: CHURCH.streetAddress,
      addressLocality: CHURCH.locality,
      addressRegion: CHURCH.region,
      addressCountry: CHURCH.country,
    },
    openingHoursSpecification: CHURCH.services.map((s) => ({
      '@type': 'OpeningHoursSpecification',
      name: s.name,
      dayOfWeek: `https://schema.org/${DAYS[s.day]}`,
      opens: s.opens,
      ...('closes' in s ? { closes: s.closes } : {}),
    })),
    sameAs: [...CHURCH.social],
  };
}

const churchRef = { '@id': `${SITE_URL}/#church` };

export function staticPageMeta(path: string): PageMeta {
  const p = STATIC_PAGES[path];
  return p
    ? { title: p.title, description: p.description, path, image: p.image }
    : { title: SITE_NAME, description: DEFAULT_DESCRIPTION, path };
}

/** A sermon page: VideoObject when there is a video. */
export function sermonMeta(s: SermonLike): PageMeta {
  const path = `/sermons/${s.slug || s.id}`;
  const title = s.speaker ? `${s.title} — ${s.speaker}` : s.title;
  const description = metaDescription(s.description) || `Watch "${s.title}"${s.speaker ? ` delivered by ${s.speaker}` : ''}.`;
  const ytId = getYouTubeId(s.videoUrl);
  const thumb = s.imageUrl || youTubeThumbnail(s.videoUrl);
  const jsonLd: JsonLd[] = [];
  if (s.videoUrl) {
    jsonLd.push({
      '@context': 'https://schema.org',
      '@type': 'VideoObject',
      name: s.title,
      description,
      thumbnailUrl: [shareImage(thumb) ?? DEFAULT_IMAGE],
      ...(s.sermonDate ? { uploadDate: s.sermonDate } : {}),
      ...(ytId ? { embedUrl: `https://www.youtube.com/embed/${ytId}` } : { contentUrl: s.videoUrl }),
      url: canonicalUrl(path),
      publisher: churchRef,
      ...(s.speaker ? { creator: { '@type': 'Person', name: s.speaker } } : {}),
    });
  }
  return { title, description, path, image: shareImage(thumb), type: 'article', jsonLd };
}

/** An event page: schema.org Event at the church (or the event's own location). */
export function eventMeta(e: EventLike): PageMeta {
  const path = `/events/${e.slug}`;
  const description = metaDescription(e.description) || e.title;
  const image = shareImage(e.imageUrl);
  const jsonLd: JsonLd[] = [{
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: e.title,
    description,
    startDate: e.startDate,
    ...(e.endDate ? { endDate: e.endDate } : {}),
    eventStatus: e.isCancelled ? 'https://schema.org/EventCancelled' : 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: {
      '@type': 'Place',
      name: e.location || CHURCH.name,
      address: {
        '@type': 'PostalAddress',
        // The venue name (e.g. "Main Auditorium") is the place name; the address is the church's.
        streetAddress: CHURCH.streetAddress,
        addressLocality: CHURCH.locality,
        addressRegion: CHURCH.region,
        addressCountry: CHURCH.country,
      },
    },
    image: [image ?? DEFAULT_IMAGE],
    organizer: { '@type': 'Organization', name: CHURCH.name, url: `${SITE_URL}/` },
    url: canonicalUrl(path),
  }];
  return { title: e.title, description, path, image, type: 'event', jsonLd };
}

export function blogMeta(b: BlogLike): PageMeta {
  const path = `/blog/${b.slug}`;
  const description = metaDescription(b.excerpt) || b.title;
  const image = shareImage(b.coverImageUrl);
  return {
    title: b.title, description, path, image, type: 'article',
    jsonLd: [{
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: b.title,
      description,
      image: [image ?? DEFAULT_IMAGE],
      ...(b.createdOn ? { datePublished: b.createdOn } : {}),
      ...(b.updatedOn ? { dateModified: b.updatedOn } : {}),
      ...(b.authorName ? { author: { '@type': 'Person', name: b.authorName } } : {}),
      publisher: churchRef,
      mainEntityOfPage: canonicalUrl(path),
    }],
  };
}

export function ministryMeta(m: MinistryLike): PageMeta {
  return {
    title: m.name,
    description: metaDescription(m.shortDescription || m.description) || `${m.name} at ${SITE_NAME}.`,
    path: `/ministries/${m.slug}`,
    image: shareImage(m.coverImageUrl),
  };
}

export function clipMeta(c: ClipLike & { slug: string }, poster?: string): PageMeta {
  const path = `/clips/${c.slug}`;
  const title = c.title || 'Short Clip';
  const description = metaDescription(c.subtitle) || 'Watch a short clip from Global Flame Ministry.';
  const ytId = getYouTubeId(c.url);
  const thumb = poster || youTubeThumbnail(c.url);
  return {
    title, description, path, image: shareImage(thumb), type: 'video.other',
    jsonLd: [{
      '@context': 'https://schema.org',
      '@type': 'VideoObject',
      name: title,
      description,
      thumbnailUrl: [shareImage(thumb) ?? DEFAULT_IMAGE],
      ...(c.createdOn ? { uploadDate: c.createdOn } : {}),
      ...(ytId ? { embedUrl: `https://www.youtube.com/embed/${ytId}` } : { contentUrl: c.url }),
      url: canonicalUrl(path),
      publisher: churchRef,
    }],
  };
}

export function seriesMeta(seriesSlug: string, seriesName?: string): PageMeta {
  return {
    title: `${seriesName || 'Series'} | Message Archive`,
    description: seriesName ? `Explore messages from the ${seriesName} series.` : 'Browse our full sermon archive.',
    path: `/sermons/series/${seriesSlug}`,
  };
}

/** Everything that goes in <head> for a page, resolved (absolute URLs, defaults filled in). */
export interface ResolvedHead {
  title: string;
  description: string;
  canonical: string;
  image: string;
  type: string;
  robots: string;
  jsonLd: JsonLd[];
}

export function resolveHead(meta: PageMeta, fullTitle: (t: string) => string): ResolvedHead {
  return {
    title: fullTitle(meta.title),
    description: meta.description || DEFAULT_DESCRIPTION,
    canonical: canonicalUrl(meta.path),
    image: absoluteUrl(meta.image) ?? DEFAULT_IMAGE,
    type: meta.type === 'event' ? 'website' : meta.type ?? 'website',
    robots: meta.noindex ? 'noindex, nofollow' : 'index, follow',
    jsonLd: [churchSchema(), ...(meta.jsonLd ?? [])],
  };
}
