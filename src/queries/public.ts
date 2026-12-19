import { sermonApi } from '../api/sermonApi';
import { eventApi } from '../api/eventApi';
import { blogApi } from '../api/blogApi';
import { bookApi } from '../api/bookApi';
import { announcementApi } from '../api/announcementApi';
import { heroApi } from '../api/heroApi';
import { ministryApi } from '../api/ministryApi';
import type { EventDto, PagedResult, SermonDto } from '../types';

/**
 * Query definitions shared by the redesigned pages and the nav prefetch (routeQueryMap),
 * so a hover-prefetch fills exactly the cache entry the page then reads.
 */

export type SermonCategory = SermonDto['category'];

export interface SermonListParams {
  page: number;
  pageSize: number;
  title?: string;
  speaker?: string;
  category?: SermonCategory;
  newestFirst?: boolean;
}

const emptyPage = <T,>(): PagedResult<T> => ({ items: [], totalCount: 0, pageNumber: 1, pageSize: 0, totalPages: 0 });

export const sermonListQuery = (p: SermonListParams) => ({
  queryKey: ['sermons', 'list', p] as const,
  queryFn: () =>
    sermonApi
      .getAll({
        pageNumber: p.page,
        pageSize: p.pageSize,
        title: p.title || undefined,
        speaker: p.speaker || undefined,
        category: p.category,
        sortBy: 'sermondate',
        isDescending: p.newestFirst !== false,
      })
      .then((r) => r.data.data ?? emptyPage<SermonDto>()),
});

/** Newest messages for Home. */
export const latestSermonsQuery = (count = 3) => ({
  queryKey: ['sermons', 'latest', count] as const,
  queryFn: () =>
    sermonApi
      .getAll({ pageNumber: 1, pageSize: count, sortBy: 'sermondate', isDescending: true })
      .then((r) => r.data.data?.items ?? []),
});

/** Speakers and the featured series for the archive's filters (the archive is small; one request). */
export const sermonFacetsQuery = () => ({
  queryKey: ['sermons', 'facets'] as const,
  queryFn: () =>
    sermonApi
      .getAll({ pageNumber: 1, pageSize: 100, sortBy: 'sermondate', isDescending: true })
      .then((r) => r.data.data?.items ?? []),
  staleTime: 10 * 60 * 1000,
});

export const sermonDetailQuery = (slug: string) => ({
  queryKey: ['sermons', 'detail', slug] as const,
  queryFn: () => sermonApi.getBySlug(slug).then((r) => (r.data.isSuccess ? r.data.data ?? null : null)),
});

/** Every message in a series, oldest first (session order). */
export const seriesSermonsQuery = (series: string) => ({
  queryKey: ['sermons', 'series', series] as const,
  queryFn: () =>
    sermonApi
      .getAll({ pageNumber: 1, pageSize: 50, series, sortBy: 'sermondate', isDescending: false })
      .then((r) => (r.data.data?.items ?? []).filter((s) => s.series.trim().toLowerCase() === series.trim().toLowerCase())),
});

export const upcomingEventsQuery = () => ({
  queryKey: ['events', 'upcoming'] as const,
  queryFn: async (): Promise<EventDto[]> => {
    const [ongoing, upcoming] = await Promise.all([
      eventApi.getOngoing({ pageSize: 20 }).then((r) => r.data.data?.items ?? []),
      eventApi.getUpcoming({ pageSize: 30 }).then((r) => r.data.data?.items ?? []),
    ]);
    const seen = new Set<number>();
    return [...ongoing, ...upcoming]
      .filter((e) => !e.isCancelled && !seen.has(e.id) && (seen.add(e.id), true))
      .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
  },
});

export const pastEventsQuery = () => ({
  queryKey: ['events', 'past'] as const,
  queryFn: () => eventApi.getPast({ pageSize: 6 }).then((r) => r.data.data?.items ?? []),
});

/** The event an admin pinned to Home ("Featured on home"), else the next upcoming one. */
export const featuredEventQuery = () => ({
  queryKey: ['events', 'featured'] as const,
  queryFn: async (): Promise<EventDto | null> => {
    const pinned = await eventApi
      .getAll({ isFeaturedOnHome: true, isCancelled: false, pageSize: 10 })
      .then((r) => r.data.data?.items ?? []);
    const now = Date.now();
    const live = pinned
      .filter((e) => new Date(e.endDate).getTime() >= now)
      .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
    if (live[0]) return live[0];
    const next = await eventApi.getUpcoming({ pageSize: 1 }).then((r) => r.data.data?.items ?? []);
    return next[0] ?? null;
  },
});

export const eventDetailQuery = (slug: string) => ({
  queryKey: ['events', 'detail', slug] as const,
  queryFn: () => eventApi.getBySlug(slug).then((r) => (r.data.isSuccess ? r.data.data ?? null : null)),
});

// ── Home previews: the newest few of each area, each linking to its full page. ──

export const latestPostsQuery = (count = 3) => ({
  queryKey: ['blog', 'latest', count] as const,
  queryFn: () => blogApi.getPublishedPosts({ pageNumber: 1, pageSize: count }).then((r) => r.data.data?.items ?? []),
});

/**
 * Blog posts for the Home hero: only the ones admin switched to "Show in the home hero" (up to 2).
 * No fallback: when admin switches every post off, no post shows in the hero (they still appear in
 * "From the blog" further down the home page).
 */
export const heroPostsQuery = () => ({
  queryKey: ['blog', 'hero'] as const,
  queryFn: () => blogApi.getFeaturedPosts({ pageNumber: 1, pageSize: 2 }).then((r) => (r.data.data?.items ?? []).slice(0, 2)),
  staleTime: 60 * 1000,
});

/**
 * The event for the Home hero: only one admin switched to "Show in the home hero", until it ends.
 * No fallback to the next upcoming event (that one still shows in the home page's events section).
 */
export const heroEventQuery = () => ({
  queryKey: ['events', 'hero'] as const,
  queryFn: async (): Promise<EventDto | null> => {
    const pinned = await eventApi
      .getAll({ isFeaturedOnHome: true, isCancelled: false, pageSize: 10 })
      .then((r) => r.data.data?.items ?? []);
    const now = Date.now();
    return (
      pinned
        .filter((e) => !e.isCancelled && new Date(e.endDate).getTime() >= now)
        .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime())[0] ?? null
    );
  },
  staleTime: 60 * 1000,
});

/** Photo slides from admin (Hero slides), active ones in display order, for the Home hero. */
export const heroPhotoSlidesQuery = () => ({
  queryKey: ['hero', 'photos'] as const,
  queryFn: () =>
    heroApi.getActiveSlides().then((r) =>
      (r.data.data ?? []).filter((h) => h.mediaType === 'Image' && h.isActive !== false).sort((a, b) => a.displayOrder - b.displayOrder),
    ),
  staleTime: 60 * 1000,
});

export const latestBooksQuery = (count = 3) => ({
  queryKey: ['books', 'latest', count] as const,
  queryFn: () => bookApi.getPublished({ pageNumber: 1, pageSize: count }).then((r) => r.data.data?.items ?? []),
});

export const latestAnnouncementsQuery = (count = 3) => ({
  queryKey: ['announcements', 'latest', count] as const,
  queryFn: () =>
    announcementApi.getAll({ pageNumber: 1, pageSize: count, module: 'Ministry' }).then((r) => (r.data.data?.items ?? []).filter((a) => a.isPublished !== false)),
});

/** Featured clips first (in their set order), then the rest, newest first. */
export const latestClipsQuery = (count = 3) => ({
  queryKey: ['clips', 'latest', count] as const,
  queryFn: () =>
    heroApi.getClips().then((r) =>
      (r.data.data ?? [])
        .filter((c) => c.isActive !== false)
        .sort((a, b) =>
          Number(b.isFeatured) - Number(a.isFeatured) ||
          (a.isFeatured ? a.featuredOrder - b.featuredOrder : 0) ||
          new Date(b.createdOn).getTime() - new Date(a.createdOn).getTime(),
        )
        .slice(0, count),
    ),
});

export const ministriesQuery = () => ({
  queryKey: ['ministries', 'all'] as const,
  queryFn: () => ministryApi.getAll({ pageSize: 50 }).then((r) => r.data.data?.items ?? []),
});

export const ministryDetailQuery = (slug: string) => ({
  queryKey: ['ministries', 'detail', slug] as const,
  queryFn: () => ministryApi.getBySlug(slug).then((r) => (r.data.isSuccess ? r.data.data ?? null : null)),
});

export const ministryEventsQuery = (slug: string) => ({
  queryKey: ['ministries', 'events', slug] as const,
  queryFn: () => ministryApi.getMinistryEvents(slug, { pageSize: 50 }).then((r) => r.data.data?.items ?? []),
});
