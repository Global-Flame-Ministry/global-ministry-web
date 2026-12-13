import { describe, expect, it } from 'vitest';
import {
  formatDate, formatTime, fromLagosInputValue, lagosParts, parseApiDate, toDateInputValue, toLagosInputValue,
} from '../dates';

// These run in whatever time zone the machine has; every result must still be Lagos time.
describe('dates (ADM-005)', () => {
  it('reads an offset-less API value as UTC', () => {
    expect(parseApiDate('2026-12-20T08:00:00')?.toISOString()).toBe('2026-12-20T08:00:00.000Z');
    expect(parseApiDate('2026-12-20T08:00:00Z')?.toISOString()).toBe('2026-12-20T08:00:00.000Z');
    expect(parseApiDate('')).toBeNull();
    expect(parseApiDate('not a date')).toBeNull();
  });

  it('formats in Lagos time', () => {
    // 23:30 UTC on the 20th is 00:30 on the 21st in Lagos.
    expect(formatDate('2026-12-20T23:30:00Z', 'en-US', { year: 'numeric', month: 'short', day: 'numeric' })).toBe('Dec 21, 2026');
    expect(formatTime('2026-12-20T08:00:00Z', 'en-GB', { hour: '2-digit', minute: '2-digit' })).toBe('09:00');
  });

  it('never shifts a plain sermon date', () => {
    expect(formatDate('2026-11-01', 'en-US', { year: 'numeric', month: 'long', day: 'numeric' })).toBe('November 1, 2026');
    expect(toDateInputValue('2026-11-01')).toBe('2026-11-01');
  });

  it('round-trips the admin datetime-local value through Lagos time', () => {
    expect(fromLagosInputValue('2026-12-20T09:00')).toBe('2026-12-20T08:00:00.000Z');
    expect(toLagosInputValue('2026-12-20T08:00:00Z')).toBe('2026-12-20T09:00');
    expect(toLagosInputValue(fromLagosInputValue('2026-12-31T23:30'))).toBe('2026-12-31T23:30');
    expect(fromLagosInputValue('')).toBeUndefined();
  });

  it('gives Lagos calendar parts', () => {
    expect(lagosParts('2026-12-31T23:30:00Z')).toEqual({ year: 2027, month: 1, day: 1, hour: 0, minute: 30 });
  });
});
