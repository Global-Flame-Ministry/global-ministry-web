import { describe, it, expect } from 'vitest';
import { seriesPath, seriesSlug } from '../series';

describe('sermon series links', () => {
  it('builds the slug SeriesDetail matches on', () => {
    expect(seriesSlug('  Faith  Series ')).toBe('faith-series');
    expect(seriesPath('Faith Series')).toBe('/sermons/series/faith-series');
  });
  it('round-trips names with URL-special characters through the router', () => {
    const path = seriesPath('Grace & Truth?');
    const param = decodeURIComponent(path.split('/').pop()!); // what useParams gives SeriesDetail
    expect(param).toBe(seriesSlug('Grace & Truth?'));
  });
  it('is used by every page that links to a series (no hand-built series URLs)', () => {
    const pages = import.meta.glob('../../pages/*.tsx', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
    for (const [file, src] of Object.entries(pages)) {
      expect(src, file).not.toMatch(/to=\{`\/sermons\/series\/\$\{/);
    }
  });
});
