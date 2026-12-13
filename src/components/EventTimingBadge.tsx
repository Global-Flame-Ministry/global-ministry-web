import React, { useEffect, useState } from 'react';

/**
 * Nigeria (Africa/Lagos) has observed a fixed UTC+1 offset with no daylight
 * saving since 1919, so "converting to Lagos" only ever shifts the wall clock.
 * Using Intl keeps us correct regardless of the viewer's own timezone.
 */
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * Nigeria's fixed UTC+1 offset. Event dates are stored as West Africa Time
 * wall-clock with no zone designator, whereas blog event dates are serialised in
 * UTC with an explicit "Z". Normalise both to an instant here so the badge is
 * correct for every viewer regardless of their own timezone.
 */
const NIGERIA_OFFSET = '+01:00';

const toDate = (value: string): Date =>
  /(?:Z|[+-]\d{2}:?\d{2})$/.test(value)
    ? new Date(value)
    : new Date(`${value}${NIGERIA_OFFSET}`);

export type EventTiming = 'upcoming' | 'soon' | 'live' | null;

/**
 * Resolve the badge state for the given window at `nowMs`:
 * - nothing once the event has ended,
 * - "Happening now" between start and end,
 * - "Coming up soon" within 30 days of the start,
 * - "Upcoming" further out.
 */
const resolveEventTiming = (
  startsAt: string | null | undefined,
  endsAt: string | null | undefined,
  nowMs: number
): EventTiming => {
  const start = startsAt ? toDate(startsAt).getTime() : NaN;
  const end = endsAt ? toDate(endsAt).getTime() : NaN;
  const hasStart = !Number.isNaN(start);
  const hasEnd = !Number.isNaN(end);

  if (!hasStart && !hasEnd) return null;
  if (hasEnd && nowMs > end) return null;

  if (hasStart && nowMs >= start) return 'live';
  if (!hasStart) return 'live';

  return start - nowMs <= THIRTY_DAYS_MS ? 'soon' : 'upcoming';
};

const LABELS: Record<'upcoming' | 'soon' | 'live', string> = {
  upcoming: 'Upcoming',
  soon: 'Coming up soon',
  live: 'Happening now',
};

const lagosDateTime = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Africa/Lagos',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: true,
});

const formatLagos = (value: string): string => {
  const d = toDate(value);
  return Number.isNaN(d.getTime()) ? '' : lagosDateTime.format(d);
};

interface EventTimingBadgeProps {
  startsAt?: string | null;
  endsAt?: string | null;
  className?: string;
}

/**
 * A small-caps pill that reports how close an event is, evaluated live in
 * Africa/Lagos time. It re-checks every minute (and whenever the tab becomes
 * visible again), and render nothing once the event has ended.
 */
const EventTimingBadge: React.FC<EventTimingBadgeProps> = ({ startsAt, endsAt, className = '' }) => {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const timer = window.setInterval(tick, 60_000);
    const onVisible = () => {
      if (!document.hidden) tick();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  const timing = resolveEventTiming(startsAt, endsAt, now);
  if (!timing) return null;

  const isLive = timing === 'live';
  const title = startsAt
    ? `${LABELS[timing]} · ${formatLagos(startsAt)} (WAT)`
    : LABELS[timing];

  return (
    <span
      title={title}
      className={`inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs font-semibold uppercase tracking-[0.1em] text-ink ${className}`}
    >
      <span aria-hidden className={`size-2 rounded-full ${isLive ? 'bg-success' : 'bg-plum'}`} />
      {LABELS[timing]}
      <span className="sr-only">{startsAt ? ` (${formatLagos(startsAt)}, West Africa Time)` : ''}</span>
    </span>
  );
};

export default EventTimingBadge;
