// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';

const restore = vi.fn(async () => ({ data: { isSuccess: true, data: null } }));
const deleteForever = vi.fn(async () => ({ data: { isSuccess: true, data: null } }));
// Recently deleted is for the main admin, who sees Restore and Delete forever.
vi.mock('../../../context/useAuthContext', () => ({
  useAuth: () => ({ isMainAdmin: true, isAdmin: true, isAuthenticated: true, authReady: true, user: null }),
}));

vi.mock('../../../api/trashApi', () => ({
  trashApi: {
    list: vi.fn(async () => ({
      data: {
        isSuccess: true,
        data: [
          { type: 'sermons', typeLabel: 'Sermon', id: 7, title: 'Fire on the Altar', deletedOn: '2026-12-12T09:00:00Z' },
          { type: 'events', typeLabel: 'Event', id: 3, title: 'Crossover Night', deletedOn: '2026-12-11T09:00:00Z' },
        ],
      },
    })),
    restore: (...a: unknown[]) => restore(...(a as [])),
    deleteForever: (...a: unknown[]) => deleteForever(...(a as [])),
  },
}));

import { AdminThemeProvider } from '../../../context/AdminThemeContext';
import AdminTrash from '../AdminTrash';

// Renders the full admin page; under a busy full test run it can pass 5 seconds.
vi.setConfig({ testTimeout: 20_000 });

// The first render loads React Query and the page; under a busy test run that can pass the 1 s default.
const SLOW = { timeout: 5000 };

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('Recently deleted (ADM-004)', () => {
  it('lists deleted items and restores one', async () => {
    render(<AdminThemeProvider><AdminTrash /></AdminThemeProvider>);
    expect(await screen.findByText('Fire on the Altar', {}, SLOW)).toBeTruthy();
    expect(screen.getByText(/Deleted Dec 12, 2026/)).toBeTruthy(); // shown in Lagos time

    fireEvent.click(screen.getAllByRole('button', { name: 'Restore Fire on the Altar' })[0]);
    await waitFor(() => expect(screen.queryByText('Fire on the Altar')).toBeNull(), SLOW);
    expect(restore).toHaveBeenCalledWith('sermons', 7);
  });

  it('asks before deleting forever and does nothing if cancelled', async () => {
    render(<AdminThemeProvider><AdminTrash /></AdminThemeProvider>);
    await screen.findByText('Crossover Night', {}, SLOW);
    fireEvent.click(screen.getAllByRole('button', { name: 'Delete Crossover Night forever' })[0]);
    const dialog = screen.getByRole('alertdialog', { name: 'Delete forever?' });
    expect(dialog.textContent).toMatch(/registrations/);
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(deleteForever).not.toHaveBeenCalled();
  });
});
