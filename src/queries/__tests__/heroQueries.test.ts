import { beforeEach, describe, expect, it, vi } from 'vitest';

const blog = vi.hoisted(() => ({ getFeaturedPosts: vi.fn(), getPublishedPosts: vi.fn() }));
const events = vi.hoisted(() => ({ getAll: vi.fn(), getUpcoming: vi.fn() }));
vi.mock('../../api/blogApi', () => ({ blogApi: blog }));
vi.mock('../../api/eventApi', () => ({ eventApi: events }));

import { heroEventQuery, heroPostsQuery } from '../public';

const page = (items: unknown[]) => ({ data: { data: { items } } });
const inDays = (d: number) => new Date(Date.now() + d * 86_400_000).toISOString();

beforeEach(() => vi.clearAllMocks());

describe('Home hero only shows what admin switched on', () => {
  it('blog: no post switched on means no post in the hero (no "newest posts" fallback)', async () => {
    blog.getFeaturedPosts.mockResolvedValue(page([]));
    blog.getPublishedPosts.mockResolvedValue(page([{ id: 1 }, { id: 2 }]));
    expect(await heroPostsQuery().queryFn()).toEqual([]);
    expect(blog.getPublishedPosts).not.toHaveBeenCalled();
  });

  it('blog: switched-on posts show, at most 2', async () => {
    blog.getFeaturedPosts.mockResolvedValue(page([{ id: 1 }, { id: 2 }, { id: 3 }]));
    expect(await heroPostsQuery().queryFn()).toEqual([{ id: 1 }, { id: 2 }]);
  });

  it('event: no event switched on means no event in the hero (no "next event" fallback)', async () => {
    events.getAll.mockResolvedValue(page([]));
    events.getUpcoming.mockResolvedValue(page([{ id: 9, endDate: inDays(3) }]));
    expect(await heroEventQuery().queryFn()).toBeNull();
    expect(events.getUpcoming).not.toHaveBeenCalled();
  });

  it('event: the soonest switched-on event that has not ended', async () => {
    events.getAll.mockResolvedValue(
      page([
        { id: 1, startDate: inDays(-10), endDate: inDays(-9) },
        { id: 2, startDate: inDays(5), endDate: inDays(6) },
        { id: 3, startDate: inDays(2), endDate: inDays(3) },
      ]),
    );
    expect((await heroEventQuery().queryFn())?.id).toBe(3);
  });
});
