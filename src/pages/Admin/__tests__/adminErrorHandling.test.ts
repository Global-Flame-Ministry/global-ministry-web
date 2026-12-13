import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// ADM-007: admin pages show the server's message (ProblemDetails detail, e.g. "A ministry with this
// name already exists...") through getErrorMessage, with their own text only as the fallback.
describe('admin error handling', () => {
  const dir = join(__dirname, '..');
  const pages = readdirSync(dir).filter(f => f.endsWith('.tsx'));

  it.each(pages)('%s has no catch that hides the server message', file => {
    const src = readFileSync(join(dir, file), 'utf8');
    const hidden = src.match(/catch\s*(\(\s*\w*\s*\))?\s*\{\s*toast\.error\(\s*['"`]/g) ?? [];
    expect(hidden).toEqual([]);
  });
});
