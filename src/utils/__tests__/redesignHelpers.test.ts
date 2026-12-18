import { describe, expect, it } from 'vitest';
import { buildIcs } from '../calendar';
import { eventWhen } from '../eventFormat';
import { sermonDate } from '../sermonFormat';
import { registrationSchema } from '../registrationSchema';
import { serviceList } from '../serviceTimes';

describe('eventWhen (Lagos time)', () => {
  it('formats one day, a range in one month, across months and with a time', () => {
    expect(eventWhen({ startDate: '2026-05-07T16:00:00Z', endDate: '2026-05-07T20:00:00Z' })).toBe('7 May 2026');
    expect(eventWhen({ startDate: '2026-05-07T16:00:00Z', endDate: '2026-05-10T20:00:00Z' })).toBe('7–10 May 2026');
    expect(eventWhen({ startDate: '2026-04-30T16:00:00Z', endDate: '2026-05-02T20:00:00Z' })).toBe('30 Apr – 2 May 2026');
    expect(eventWhen({ startDate: '2026-05-07T16:00:00Z', endDate: '2026-05-07T20:00:00Z' }, true)).toBe('7 May 2026, 5:00 PM');
  });

  it('uses the Lagos day, not UTC, near midnight', () => {
    // 23:30 UTC on 6 May is 00:30 on 7 May in Lagos.
    expect(eventWhen({ startDate: '2026-05-06T23:30:00Z', endDate: '2026-05-06T23:45:00Z' })).toBe('7 May 2026');
  });
});

describe('sermonDate', () => {
  it('shows the calendar day without shifting it', () => {
    expect(sermonDate({ sermonDate: '2026-05-10' })).toBe('10 May 2026');
  });
});

describe('buildIcs', () => {
  const ics = buildIcs(
    { id: 7, title: 'Royal Priesthood, 2027; Day 1', startDate: '2027-05-07T16:00:00Z', endDate: '2027-05-07T20:00:00Z', location: 'Jos', url: 'https://www.globalflameministry.org/events/rp' },
    new Date('2027-01-01T00:00:00Z'),
  )!;

  it('writes a valid VEVENT in UTC with CRLF line ends', () => {
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(ics).toContain('DTSTART:20270507T160000Z');
    expect(ics).toContain('DTEND:20270507T200000Z');
    expect(ics).toContain('UID:event-7@globalflameministry.org');
    expect(ics.trimEnd().endsWith('END:VCALENDAR')).toBe(true);
  });

  it('escapes commas and semicolons in text', () => {
    expect(ics).toContain('SUMMARY:Royal Priesthood\\, 2027\\; Day 1');
  });

  it('returns null for an unreadable date', () => {
    expect(buildIcs({ id: 1, title: 'x', startDate: 'nope', endDate: 'nope' })).toBeNull();
  });
});

describe('registrationSchema', () => {
  it('accepts a blank phone and rejects a bad email in plain words', () => {
    expect(registrationSchema.safeParse({ fullName: 'Grace A', email: 'grace@example.com', phone: '' }).success).toBe(true);
    const bad = registrationSchema.safeParse({ fullName: 'Grace A', email: 'grace@', phone: '' });
    expect(bad.success).toBe(false);
    expect(bad.error?.issues[0].message).toMatch(/full email address/);
  });

  it('rejects letters in the phone number', () => {
    expect(registrationSchema.safeParse({ fullName: 'Grace A', email: 'g@e.co', phone: 'call me' }).success).toBe(false);
  });
});

describe('serviceList', () => {
  it('gives the four confirmed services with formatted times', () => {
    expect(serviceList()).toEqual([
      { day: 'Tuesday', name: 'Power Service', time: '3:00 PM', until: undefined },
      { day: 'Saturday', name: 'Morning Glory', time: '6:30 AM', until: '8:00 AM' },
      { day: 'Saturday', name: 'Discipleship Class', time: '8:00 AM', until: undefined },
      { day: 'Thursday', name: 'Counselling Session', time: '10:00 AM', until: undefined },
    ]);
  });
});
