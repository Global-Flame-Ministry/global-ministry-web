/**
 * ADM-005: one place for dates. The API stores and returns UTC ("…Z"); the ministry lives in
 * West Africa Time (Africa/Lagos, a fixed UTC+1). Everything shown to people is formatted in
 * Lagos time, whatever the viewer's own time zone, and admin date-time inputs are read as Lagos time.
 *
 * Sermon dates are plain calendar dates ("2026-11-01") and are shown as that day, never shifted.
 */

export const CHURCH_TIME_ZONE = 'Africa/Lagos';

type DateInput = string | number | Date | null | undefined;

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const HAS_OFFSET = /(?:Z|[+-]\d{2}:?\d{2})$/i;

/** Parses an API value. A date-time without an offset is taken as UTC (how the API stores it). */
export function parseApiDate(value: DateInput): Date | null {
  if (value === null || value === undefined || value === '') return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value === 'number') return new Date(value);
  const s = value.trim();
  const d = new Date(DATE_ONLY.test(s) || HAS_OFFSET.test(s) ? s : `${s}Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** A plain date ("yyyy-mm-dd") is a calendar day: format it in UTC so it never moves a day. */
const zoneFor = (value: DateInput) =>
  typeof value === 'string' && DATE_ONLY.test(value.trim()) ? 'UTC' : CHURCH_TIME_ZONE;

const DEFAULT_DATE: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'short', day: 'numeric' };
const DEFAULT_TIME: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit' };

/** `new Date(v).toLocaleDateString(locale, options)`, but pinned to Lagos time. Empty string if invalid. */
export function formatDate(value: DateInput, locale = 'en-US', options: Intl.DateTimeFormatOptions = DEFAULT_DATE): string {
  const d = parseApiDate(value);
  return d ? d.toLocaleDateString(locale, { ...options, timeZone: zoneFor(value) }) : '';
}

/** `new Date(v).toLocaleTimeString(locale, options)`, pinned to Lagos time. */
export function formatTime(value: DateInput, locale = 'en-US', options: Intl.DateTimeFormatOptions = DEFAULT_TIME): string {
  const d = parseApiDate(value);
  return d ? d.toLocaleTimeString(locale, { ...options, timeZone: CHURCH_TIME_ZONE }) : '';
}

/** `new Date(v).toLocaleString(locale, options)`, pinned to Lagos time. */
export function formatDateTime(
  value: DateInput,
  locale = 'en-US',
  options: Intl.DateTimeFormatOptions = { ...DEFAULT_DATE, ...DEFAULT_TIME },
): string {
  const d = parseApiDate(value);
  return d ? d.toLocaleString(locale, { ...options, timeZone: zoneFor(value) }) : '';
}

/** The Lagos calendar parts of a value (month is 1–12), for "same day?" style comparisons. */
export function lagosParts(value: DateInput): { year: number; month: number; day: number; hour: number; minute: number } | null {
  const d = parseApiDate(value);
  if (!d) return null;
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: zoneFor(value),
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(d);
  const get = (type: string) => Number(parts.find(p => p.type === type)?.value ?? 0);
  return { year: get('year'), month: get('month'), day: get('day'), hour: get('hour'), minute: get('minute') };
}

const pad = (n: number) => String(n).padStart(2, '0');

/** API UTC value → "yyyy-MM-ddTHH:mm" in Lagos time, for an <input type="datetime-local">. */
export function toLagosInputValue(value: DateInput): string {
  const p = lagosParts(value);
  return p ? `${p.year}-${pad(p.month)}-${pad(p.day)}T${pad(p.hour)}:${pad(p.minute)}` : '';
}

/** "yyyy-MM-ddTHH:mm" typed in Lagos time → UTC ISO string for the API. Undefined if empty/invalid. */
export function fromLagosInputValue(value: string | null | undefined): string | undefined {
  if (!value) return undefined;
  const withSeconds = /T\d{2}:\d{2}$/.test(value) ? `${value}:00` : value;
  const d = new Date(`${withSeconds}+01:00`); // Lagos is a fixed UTC+1 (no daylight saving)
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
}

/** Now as a datetime-local value in Lagos time (for `min=` on schedule pickers). */
export const lagosInputNow = (offsetMs = 0) => toLagosInputValue(new Date(Date.now() + offsetMs));

/** API date-only or date-time value → "yyyy-MM-dd" for an <input type="date">. */
export function toDateInputValue(value: DateInput): string {
  if (typeof value === 'string' && DATE_ONLY.test(value.trim())) return value.trim();
  const p = lagosParts(value);
  return p ? `${p.year}-${pad(p.month)}-${pad(p.day)}` : '';
}
