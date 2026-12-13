import { Link } from 'react-router-dom';
import type { EventDto } from '../../types';
import { lagosParts } from '../../utils/dates';
import { MONTHS, eventKind, eventPath, eventWhen } from '../../utils/eventFormat';
import { cldSrcSet, cldUrl, isCloudinaryImage } from '../../utils/cloudinary';
import { cn } from '../ui/cn';
import { Skeleton } from '../ui/States';
import { buttonClasses } from '../ui/buttonStyles';




/** Calendar block: month over day, Lagos time. */
export function DateBadge({ date, tone = 'plum' }: { date: string; tone?: 'plum' | 'quiet' }) {
  const p = lagosParts(date);
  if (!p) return null;
  return (
    <div
      className={cn(
        'flex size-16 shrink-0 flex-col items-center justify-center rounded-md text-center sm:size-[4.5rem]',
        tone === 'plum' ? 'bg-plum text-white' : 'border border-line bg-canvas text-ink',
      )}
      aria-hidden="true"
    >
      <span className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] opacity-90">{MONTHS[p.month - 1]}</span>
      <span className="text-2xl font-bold leading-none tracking-[-0.02em] tnum">{p.day}</span>
    </div>
  );
}


/** Upcoming event as a list row: date block, title, when and where, one action. */
export function EventRow({ event, emphasis = false }: { event: EventDto; emphasis?: boolean }) {
  const canRegister = event.acceptsRegistrations && event.canRegister !== false;
  return (
    <article className="relative flex items-center gap-4 rounded-lg border border-line bg-surface p-4 transition-colors hover:border-line-strong sm:gap-5 sm:p-5">
      <DateBadge date={event.startDate} tone={emphasis ? 'plum' : 'quiet'} />
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold uppercase tracking-[0.1em] text-plum">{eventKind(event)}</p>
        <h3 className="mt-1 text-lg font-semibold leading-snug tracking-[-0.01em]">
          <Link to={eventPath(event)} className="after:absolute after:inset-0 after:content-[''] hover:underline hover:underline-offset-4">
            {event.title}
          </Link>
        </h3>
        <p className="mt-1 text-sm text-muted">
          <time dateTime={event.startDate}>{eventWhen(event, true)}</time>
          {!!event.location && <><span aria-hidden="true"> · </span>{event.location}</>}
        </p>
      </div>
      <span
        className={cn(buttonClasses(canRegister && emphasis ? 'primary' : 'secondary', 'sm'), 'relative z-10 hidden sm:inline-flex')}
        aria-hidden="true"
      >
        {canRegister ? 'Register' : 'Details'}
      </span>
    </article>
  );
}

export function EventRowSkeleton() {
  return (
    <div className="flex items-center gap-4 rounded-lg border border-line bg-surface p-4 sm:p-5">
      <Skeleton className="size-16 sm:size-[4.5rem]" />
      <div className="flex-1 space-y-2.5">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-5 w-3/5" />
        <Skeleton className="h-3.5 w-2/5" />
      </div>
    </div>
  );
}

/** Event flyer, kept whole (flyers carry text, so never crop them). */
export function Flyer({ event, width, className, priority }: { event: EventDto; width: number; className?: string; priority?: boolean }) {
  if (!event.imageUrl) {
    return (
      <div className={cn('flex aspect-[4/5] items-center justify-center rounded-md bg-subtle p-6 text-center text-sm text-muted', className)}>
        {event.title}
      </div>
    );
  }
  const cld = isCloudinaryImage(event.imageUrl);
  return (
    <div className={cn('overflow-hidden rounded-md bg-subtle', className)}>
      <img
        src={cld ? cldUrl(event.imageUrl, { width }) : event.imageUrl}
        srcSet={cld ? cldSrcSet(event.imageUrl, width) : undefined}
        sizes={`${width}px`}
        alt={`Flyer for ${event.title}`}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        className="block h-auto w-full"
      />
    </div>
  );
}

/** Past event: flyer on top, then dates and the title. */
export function PastEventCard({ event }: { event: EventDto }) {
  return (
    <Link to={eventPath(event)} className="group flex flex-col overflow-hidden rounded-lg border border-line bg-surface hover:border-line-strong">
      <Flyer event={event} width={420} className="rounded-none" />
      <div className="p-5">
        <p className="text-sm text-muted">
          {eventWhen(event)}
          {!!event.location && <><span aria-hidden="true"> · </span>{event.location}</>}
        </p>
        <h3 className="mt-1 text-lg font-semibold leading-snug group-hover:underline group-hover:underline-offset-4">{event.title}</h3>
      </div>
    </Link>
  );
}
