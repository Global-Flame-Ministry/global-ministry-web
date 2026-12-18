import { parseApiDate } from './dates';

export interface CalendarEvent {
  id: number | string;
  title: string;
  startDate: string;
  endDate: string;
  location?: string | null;
  description?: string | null;
  url?: string;
}

const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

/** RFC 5545 text escaping, then line folding at 75 octets (approximated by characters). */
const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
const fold = (line: string) => line.match(/.{1,74}/g)!.join('\r\n ');

/**
 * An .ics file for "Add to calendar". Times are UTC instants (the API stores UTC), so every
 * calendar shows them in the viewer's zone correctly. Returns null for unparseable dates.
 */
export function buildIcs(e: CalendarEvent, now = new Date()): string | null {
  const start = parseApiDate(e.startDate);
  const end = parseApiDate(e.endDate) ?? start;
  if (!start || !end) return null;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Global Flame Ministry//Events//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:event-${e.id}@globalflameministry.org`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end < start ? start : end)}`,
    `SUMMARY:${esc(e.title)}`,
    ...(e.location ? [`LOCATION:${esc(e.location)}`] : []),
    ...(e.description ? [`DESCRIPTION:${esc(e.description.slice(0, 900))}`] : []),
    ...(e.url ? [`URL:${e.url}`] : []),
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lines.map(fold).join('\r\n') + '\r\n';
}

/** Triggers a download of the .ics file in the browser. */
export function downloadIcs(e: CalendarEvent): boolean {
  const ics = buildIcs(e);
  if (!ics) return false;
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `${e.title.replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-').toLowerCase() || 'event'}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
