// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

vi.mock('../../../context/useAuthContext', () => ({
  useAuth: () => ({ isMainAdmin: true, isAdmin: true, isAuthenticated: true, authReady: true, user: null }),
}));
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock('react-hot-toast', () => ({ default: toast }));

const api = vi.hoisted(() => ({
  stats: vi.fn(),
  subscribers: vi.fn(),
  campaigns: vi.fn(),
  remind: vi.fn(),
  remindAll: vi.fn(),
  exportCsv: vi.fn(),
  removeSubscriber: vi.fn(),
}));
vi.mock('../../../api/newsletterApi', async (orig) => ({
  ...(await orig<typeof import('../../../api/newsletterApi')>()),
  newsletterApi: api,
}));

import { AdminThemeProvider } from '../../../context/AdminThemeContext';
import AdminNewsletter from '../AdminNewsletter';

const row = (over: Record<string, unknown>) => ({
  id: 1, email: 'ada@example.com', name: 'Ada', status: 'Pending', topics: ['Blog'], source: 'footer', isMember: false,
  requestedAt: '2026-12-20T10:00:00Z', consentedAt: null, consentVersion: null, unsubscribedAt: null,
  lastEmailedAt: '2026-12-20T10:00:00Z', ...over,
});

const open = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter><AdminThemeProvider><AdminNewsletter /></AdminThemeProvider></MemoryRouter>
    </QueryClientProvider>,
  );

beforeEach(() => {
  Object.values(api).forEach((f) => f.mockReset());
  toast.success.mockReset();
  toast.error.mockReset();
  api.stats.mockResolvedValue({ active: 1, pending: 4, unsubscribed: 0, activeBlog: 1 });
  api.subscribers.mockResolvedValue({
    items: [row({}), row({ id: 2, email: 'bee@example.com', status: 'Active', consentedAt: '2026-12-21T10:00:00Z' })],
    totalCount: 2, pageNumber: 1, pageSize: 25,
  });
  api.campaigns.mockResolvedValue({ items: [], totalCount: 0, pageNumber: 1, pageSize: 10 });
});
afterEach(cleanup);

describe('Newsletter reminders', () => {
  it('offers a reminder only to people who have not confirmed, and says when they were last emailed', async () => {
    open();
    expect((await screen.findAllByRole('button', { name: 'Send ada@example.com a reminder to confirm' }, { timeout: 5000 })).length).toBeGreaterThan(0);
    expect(screen.queryAllByRole('button', { name: 'Send bee@example.com a reminder to confirm' })).toHaveLength(0);
    expect(screen.getAllByText(/Last emailed/).length).toBeGreaterThan(0);
  });

  it('sends one reminder', async () => {
    api.remind.mockResolvedValue({ sent: 1, skipped: 0 });
    open();
    fireEvent.click((await screen.findAllByRole('button', { name: 'Send ada@example.com a reminder to confirm' }, { timeout: 5000 }))[0]);
    await waitFor(() => expect(api.remind).toHaveBeenCalledWith(1));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Reminder sent to ada@example.com'));
  });

  it('reminds everyone after asking first, and reports who was skipped', async () => {
    api.remindAll.mockResolvedValue({ sent: 3, skipped: 1 });
    open();
    fireEvent.click(await screen.findByRole('button', { name: /Remind all not confirmed \(4\)/ }, { timeout: 5000 }));
    const dialog = screen.getByRole('alertdialog');
    expect(dialog.textContent).toContain('last 24 hours');
    expect(api.remindAll).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Send reminders' }));
    await waitFor(() => expect(api.remindAll).toHaveBeenCalled());
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Reminder sent to 3 people. 1 skipped (emailed in the last 24 hours).'));
  });
});
