import type { EventDto } from '../types';
import { formatDate, formatTime, lagosParts } from './dates';

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const eventPath = (e: Pick<EventDto, 'slug' | 'id'>) => `/events/${e.slug || e.id}`;

/** "7–10 May 2026", "30 Apr – 2 May 2026" or "12 May 2026, 5:00 PM" (Lagos time). */
export function eventWhen(e: Pick<EventDto, 'startDate' | 'endDate'>, withTime = false): string {
  const a = lagosParts(e.startDate);
  const b = lagosParts(e.endDate);
  if (!a) return '';
  const time = withTime ? `, ${formatTime(e.startDate, 'en-GB', { hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase()}` : '';
  if (!b || (a.year === b.year && a.month === b.month && a.day === b.day)) {
    return `${a.day} ${MONTHS[a.month - 1]} ${a.year}${time}`;
  }
  if (a.year === b.year && a.month === b.month) return `${a.day}–${b.day} ${MONTHS[a.month - 1]} ${a.year}`;
  if (a.year === b.year) return `${a.day} ${MONTHS[a.month - 1]} – ${b.day} ${MONTHS[b.month - 1]} ${a.year}`;
  return `${formatDate(e.startDate, 'en-GB')} – ${formatDate(e.endDate, 'en-GB')}`;
}

/** The ministry an event belongs to, or Church-wide. */
export const eventKind = (e: EventDto) => (e.ministryName ? e.ministryName : 'Church-wide');
