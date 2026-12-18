import type { QueryFunction } from '@tanstack/react-query';
import { sermonApi } from '../api/sermonApi';
import { bookApi } from '../api/bookApi';
import { blogApi } from '../api/blogApi';
import { ministryApi } from '../api/ministryApi';
import { myProfileQuery } from '../hooks/useMyProfile';
import {
  eventDetailQuery, featuredEventQuery, latestSermonsQuery, pastEventsQuery, sermonDetailQuery,
  sermonFacetsQuery, sermonListQuery, upcomingEventsQuery,
} from '../queries/public';

export interface RouteQuery {
  queryKey: readonly unknown[];
  queryFn: QueryFunction<unknown>;
}

export interface RouteQueryEntry {
  pattern: string;
  getQueries: (params: Record<string, string | undefined>) => RouteQuery[];
}

export const routeQueryMap: RouteQueryEntry[] = [
  // Redesigned pages: the same query definitions the pages use (src/queries/public.ts).
  { pattern: '/', getQueries: () => [latestSermonsQuery(3), featuredEventQuery()] },
  { pattern: '/sermons', getQueries: () => [sermonListQuery({ page: 1, pageSize: 12, newestFirst: true }), sermonFacetsQuery()] },
  {
    pattern: '/sermons/series/:seriesSlug',
    getQueries: () => [
      {
        queryKey: ['seriesDetailSermons'],
        queryFn: () =>
          sermonApi.getAll({ pageSize: 100 }).then(res => res.data.data?.items ?? []),
      },
    ],
  },
  { pattern: '/sermons/:slug', getQueries: (params) => [sermonDetailQuery(params.slug!)] },
  { pattern: '/events', getQueries: () => [upcomingEventsQuery(), pastEventsQuery()] },
  { pattern: '/events/:slug', getQueries: (params) => [eventDetailQuery(params.slug!)] },
  {
    pattern: '/ministries',
    getQueries: () => [
      {
        queryKey: ['ministries'],
        queryFn: () =>
          ministryApi.getAll({ pageSize: 50 }).then(res => res.data.data?.items ?? []),
      },
    ],
  },
  {
    pattern: '/ministries/:slug',
    getQueries: (params) => [
      {
        queryKey: ['ministry', params.slug],
        queryFn: async () => {
          const res = await ministryApi.getBySlug(params.slug!);
          if (!res.data.isSuccess || !res.data.data) throw new Error(res.data.message || 'Ministry not found.');
          return res.data.data;
        },
      },
      {
        queryKey: ['ministryEvents', params.slug],
        queryFn: () =>
          ministryApi.getMinistryEvents(params.slug!, { pageSize: 50 }).then(res => res.data.data?.items ?? []),
      },
    ],
  },
  {
    pattern: '/blog',
    getQueries: () => [
      {
        queryKey: ['publishedBlogPosts', 1, 9, 'All', ''],
        queryFn: async () => {
          const response = await blogApi.getPublishedPosts({ pageNumber: 1, pageSize: 9 });
          if (!response.data.isSuccess) throw new Error(response.data.message || 'Failed to load posts');
          return {
            items: response.data.data?.items ?? [],
            totalCount: response.data.data?.totalCount ?? 0,
          };
        },
      },
    ],
  },
  {
    pattern: '/blog/:slug',
    getQueries: (params) => [
      {
        queryKey: ['blogPost', params.slug],
        queryFn: async () => {
          const response = await blogApi.getBlogPostBySlug(params.slug!);
          if (!response.data.isSuccess || !response.data.data)
            throw new Error(response.data.message || 'Post not found');
          const postData = response.data.data;
          const relatedResponse = await blogApi.getPublishedPosts({
            department: postData.department,
            pageSize: 4,
          });
          const relatedPosts = (relatedResponse.data.data?.items ?? [])
            .filter((item) => item.slug !== params.slug)
            .slice(0, 3);
          return { post: postData, relatedPosts };
        },
      },
    ],
  },
  {
    pattern: '/books',
    getQueries: () => [
      {
        queryKey: ['publishedBooks'],
        queryFn: () =>
          bookApi.getPublished({ pageSize: 50, pageNumber: 1 }).then(res => {
            if (!res.data.isSuccess) throw new Error('Could not load books right now.');
            return res.data.data?.items ?? [];
          }),
      },
    ],
  },
  {
    pattern: '/dashboard',
    getQueries: () => [
      { queryKey: [...myProfileQuery.queryKey], queryFn: myProfileQuery.queryFn },
    ],
  },
];
