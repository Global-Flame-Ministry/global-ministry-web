// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import ErrorBoundary from '../ErrorBoundary';
import { isChunkLoadError, reloadForNewBuild } from '../../utils/chunkError';

const Boom = ({ message }: { message: string }): never => { throw new Error(message); };

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('ErrorBoundary (CQ-004)', () => {
  it('shows a message with a way out instead of a blank page', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<ErrorBoundary><Boom message="kaboom" /></ErrorBoundary>);
    expect(screen.getByRole('alert').textContent).toContain('Something went wrong');
    expect(screen.getByText('Go back home').getAttribute('href')).toBe('/');
    expect(screen.getByRole('alert').textContent).not.toContain('kaboom'); // no internals shown
  });

  it('recovers when the route changes', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { rerender } = render(<ErrorBoundary resetKey="/a"><Boom message="x" /></ErrorBoundary>);
    expect(screen.getByRole('alert')).toBeTruthy();
    rerender(<ErrorBoundary resetKey="/b"><p>Next page</p></ErrorBoundary>);
    expect(screen.getByText('Next page')).toBeTruthy();
  });
});

describe('stale page code after a deploy', () => {
  it('recognises the browsers\' chunk-load errors', () => {
    expect(isChunkLoadError(new TypeError('Failed to fetch dynamically imported module: https://x/assets/Admin-abc.js'))).toBe(true);
    expect(isChunkLoadError(new TypeError('Importing a module script failed.'))).toBe(true);
    expect(isChunkLoadError(new Error('Cannot read properties of undefined'))).toBe(false);
  });

  it('reloads once, then not again within a minute', () => {
    const store = new Map<string, string>();
    const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) };
    const reload = vi.fn();
    expect(reloadForNewBuild(storage, reload, 1_000_000)).toBe(true);
    expect(reloadForNewBuild(storage, reload, 1_030_000)).toBe(false);
    expect(reloadForNewBuild(storage, reload, 1_070_000)).toBe(true);
    expect(reload).toHaveBeenCalledTimes(2);
  });
});
