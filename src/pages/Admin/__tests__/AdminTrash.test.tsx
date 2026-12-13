// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';

const restore = vi.fn(async () => ({ data: { isSuccess: true, data: null } }));
const deleteForever = vi.fn(async () => ({ data: { isSuccess: true, data: null } }));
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

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('Recently deleted (ADM-004)', () => {
  it('lists deleted items and restores one', async () => {
    render(<AdminThemeProvider><AdminTrash /></AdminThemeProvider>);
    expect(await screen.findByText('Fire on the Altar')).toBeTruthy();
    expect(screen.getByText(/deleted Dec 12, 2026/)).toBeTruthy(); // shown in Lagos time

    fireEvent.click(screen.getAllByRole('button', { name: /Restore/ })[0]);
    await waitFor(() => expect(screen.queryByText('Fire on the Altar')).toBeNull());
    expect(restore).toHaveBeenCalledWith('sermons', 7);
  });

  it('asks before deleting forever and does nothing if cancelled', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    render(<AdminThemeProvider><AdminTrash /></AdminThemeProvider>);
    await screen.findByText('Crossover Night');
    fireEvent.click(screen.getAllByRole('button', { name: /Delete forever/ })[1]);
    expect(window.confirm).toHaveBeenCalledWith(expect.stringContaining('registrations'));
    expect(deleteForever).not.toHaveBeenCalled();
  });
});
