// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { MinistryResponseDto } from '../../types';

const ministries = vi.hoisted(() => ({ list: [] as unknown[] }));

// Every Home area reads from these queries; only the ministries one returns data here.
vi.mock('../../queries/public', () => {
  const empty = (key: string) => () => ({ queryKey: [key], queryFn: async () => [] });
  return {
    featuredEventQuery: () => ({ queryKey: ['featured'], queryFn: async () => null }),
    upcomingEventsQuery: empty('upcoming'),
    latestSermonsQuery: empty('sermons'),
    latestClipsQuery: empty('clips'),
    latestPostsQuery: empty('posts'),
    latestAnnouncementsQuery: empty('announcements'),
    latestBooksQuery: empty('books'),
    ministriesQuery: () => ({ queryKey: ['ministries', 'all'], queryFn: async () => ministries.list }),
    heroPhotoSlidesQuery: empty('hero'),
    heroPostsQuery: empty('hero-posts'),
    heroEventQuery: () => ({ queryKey: ['hero-event'], queryFn: async () => null }),
  };
});

// The testimony form needs the signed-in user; it isn't part of what these tests check.
vi.mock('../../components/TestimonyModal', () => ({ default: () => null }));

import Home from '../Home';

const ministry = (id: number, name: string, slug: string): MinistryResponseDto => ({
  id, name, slug,
  shortDescription: `${name} description`,
  description: null,
  coverImageUrl: null,
  leaderName: 'Pastor Test',
  leaderTitle: null,
  leaderImageUrl: null,
  contactEmail: null,
  displayOrder: id,
  isPublished: true,
  createdOn: '2026-01-01T00:00:00Z',
  updatedOn: null,
});

function renderHome() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <HelmetProvider>
      <QueryClientProvider client={client}>
        <MemoryRouter><Home /></MemoryRouter>
      </QueryClientProvider>
    </HelmetProvider>,
  );
}

afterEach(cleanup);
// Renders the whole Home page; on a busy machine the first render can pass 5 s.
vi.setConfig({ testTimeout: 20_000 });

describe('Home "Find your place to belong"', () => {
  it('lists the ministries published in admin, in their order, linking to each ministry page', async () => {
    ministries.list = [ministry(1, 'Prayer Ministry', 'prayer-ministry'), ministry(2, 'Choir', 'choir')];
    renderHome();
    await screen.findByText('Prayer Ministry');
    const section = screen.getByRole('heading', { name: 'Find your place to belong' }).closest('section')!;
    const names = [...section.querySelectorAll('h3')].map((h) => h.textContent);
    expect(names).toEqual(['Prayer Ministry', 'Choir']);
    expect(screen.getByRole('link', { name: /Prayer Ministry/ }).getAttribute('href')).toBe('/ministries/prayer-ministry');
    expect(screen.queryByText('Daughters of Honour')).toBeNull();
  });

  it('shows at most three, with a link to all ministries', async () => {
    ministries.list = [1, 2, 3, 4].map((i) => ministry(i, `Ministry ${i}`, `m-${i}`));
    renderHome();
    await screen.findByText('Ministry 1');
    expect(screen.queryByText('Ministry 4')).toBeNull();
    expect(screen.getByRole('link', { name: 'See all ministries' }).getAttribute('href')).toBe('/ministries');
  });

  it('is hidden when no ministry is published', async () => {
    ministries.list = [];
    renderHome();
    await screen.findByRole('heading', { name: 'The Word, for this season' });
    await new Promise((r) => setTimeout(r, 0));
    expect(screen.queryByRole('heading', { name: 'Find your place to belong' })).toBeNull();
  });
});
