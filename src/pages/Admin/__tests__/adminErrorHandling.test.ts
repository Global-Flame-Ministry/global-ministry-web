import { describe, expect, it } from 'vitest';

// ADM-007: admin pages show the server's message (ProblemDetails detail, e.g. "A ministry with this
// name already exists...") through getErrorMessage, with their own text only as the fallback.
const sources = import.meta.glob('../*.tsx', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

describe('admin error handling', () => {
  it('finds the admin pages', () => {
    expect(Object.keys(sources).length).toBeGreaterThan(10);
  });

  it.each(Object.entries(sources))('%s has no catch that hides the server message', (_file, src) => {
    const hidden = src.match(/catch\s*(\(\s*\w*\s*\))?\s*\{\s*toast\.error\(\s*['"`]/g) ?? [];
    expect(hidden).toEqual([]);
  });
});
