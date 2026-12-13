import { describe, it, expect } from 'vitest';
import { formatClock, serviceTimes } from '../serviceTimes';

describe('service times (confirmed 2026-12-13)', () => {
  it('formats 24-hour times', () => {
    expect(formatClock('15:00')).toBe('3:00 PM');
    expect(formatClock('06:30')).toBe('6:30 AM');
    expect(formatClock('00:05')).toBe('12:05 AM');
    expect(formatClock('12:00')).toBe('12:00 PM');
  });
  it('lists the confirmed services', () => {
    expect(serviceTimes()).toEqual([
      'Tue · Power Service · 3:00 PM',
      'Sat · Morning Glory · 6:30 AM',
      'Sat · Discipleship Class · 8:00 AM',
      'Thu · Counselling Session · 10:00 AM',
    ]);
  });
  it('the Contact page no longer shows the old weekend times', () => {
    const pages = import.meta.glob('../../pages/Contact.tsx', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
    expect(Object.values(pages)[0]).not.toMatch(/9am, 11am/);
  });
});
