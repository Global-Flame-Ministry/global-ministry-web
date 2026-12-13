// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

vi.mock('../../../api/adminApi', () => ({
  adminApi: {
    getDashboardStats: vi.fn(async () => ({
      data: {
        isSuccess: true,
        data: {
          totalUsers: 42, totalContacts: 7, totalPrayerRequests: 5, totalTestimonies: 3,
          totalBooks: 2, publishedBooks: 1, draftBooks: 1, featuredBooks: 0,
          totalEvents: 4, totalSermons: 9, totalAnnouncements: 1, pendingPrayerRequests: 2,
        },
      },
    })),
  },
}));

import { AdminThemeProvider } from '../../../context/AdminThemeContext';
import Admin from '../Admin';

afterEach(cleanup);

describe('Admin dashboard (ADM-002)', () => {
  it('shows real counts only: no made-up growth badges, insight text or donation stats', async () => {
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <AdminThemeProvider>
          <MemoryRouter>
            <Admin />
          </MemoryRouter>
        </AdminThemeProvider>
      </QueryClientProvider>,
    );
    expect(await screen.findByText('42')).toBeTruthy();
    const text = document.body.textContent ?? '';
    expect(text).not.toMatch(/\+\d+%/); // the made-up "+12% this month" style badges
    expect(text).not.toContain('this month');
    expect(text).not.toContain('Platform Insight');
    expect(text).not.toContain('Donations');
    expect(text).not.toContain('₦');
    expect(text).not.toContain('Weekly Activity'); // the chart drew hard-coded sample numbers
    expect(document.querySelector('svg.recharts-surface')).toBeNull();
  });
});
