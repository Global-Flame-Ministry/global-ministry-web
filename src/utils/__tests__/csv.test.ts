import { describe, expect, it } from 'vitest';
import { csvCell, fileSlug, toCsv } from '../csv';
import { registrationsCsv } from '../registrationsCsv';

describe('CSV export (ADM-009)', () => {
  it('quotes cells and doubles inner quotes', () => {
    expect(toCsv([['a', 'b "c"'], [1, null]])).toBe('"a","b ""c"""\r\n"1",""');
  });

  it('defuses spreadsheet formulas', () => {
    expect(csvCell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
    expect(csvCell('+2348000')).toBe(`"'+2348000"`);
    expect(csvCell('@SUM(A1)')).toBe(`"'@SUM(A1)"`);
    expect(csvCell('Ada')).toBe('"Ada"');
  });

  it('writes one row per registration with Lagos times', () => {
    const csv = registrationsCsv([
      { id: 1, eventId: 2, eventTitle: 'Camp', fullName: 'Ada Obi', email: 'ada@example.test', phoneNumber: null, registeredAt: '2026-12-20T23:30:00Z' },
    ]);
    const [header, row] = csv.split('\r\n');
    expect(header).toBe('"Name","Email","Phone","Registered (Lagos time)"');
    expect(row).toContain('"Ada Obi","ada@example.test",""');
    expect(row).toContain('21 Dec 2026, 00:30'); // 23:30 UTC is 00:30 the next day in Lagos
  });

  it('makes safe file names', () => {
    expect(fileSlug('Youth Camp 2026: Fire!')).toBe('youth-camp-2026-fire');
  });
});
