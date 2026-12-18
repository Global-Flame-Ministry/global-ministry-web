import { CHURCH } from '../seo/site';

/** '15:00' -> '3:00 PM' */
export function formatClock(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${suffix}`;
}

/**
 * Service times for display, from the same list the Church JSON-LD uses (src/seo/site.ts),
 * so the page and search results can't disagree. Confirmed by the church 2026-12-13.
 */
export const serviceTimes = (): string[] =>
  CHURCH.services.map(s => `${s.day.slice(0, 3)} · ${s.name} · ${formatClock(s.opens)}`);

export interface ServiceSlot {
  day: string;
  name: string;
  /** "3:00 PM" */
  time: string;
  /** "8:00 AM" when the service has a set end. */
  until?: string;
}

/** Structured service times for cards and strips (same source as serviceTimes()). */
export const serviceList = (): ServiceSlot[] =>
  CHURCH.services.map(s => ({
    day: s.day,
    name: s.name,
    time: formatClock(s.opens),
    until: 'closes' in s && s.closes ? formatClock(s.closes) : undefined,
  }));
