import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import SEO from '../components/SEO';
import { pastEventsQuery, upcomingEventsQuery } from '../queries/public';
import { serviceList } from '../utils/serviceTimes';
import { SERVICE_NOTES } from '../content/church';
import { Container, Section, SectionHeading } from '../components/ui/Layout';
import { Button, LinkButton } from '../components/ui/Button';
import { EmptyState, ErrorState, LoadingRegion } from '../components/ui/States';
import { cn } from '../components/ui/cn';
import { EventRow, EventRowSkeleton, PastEventCard } from '../components/cards/EventCard';
import { eventKind } from '../utils/eventFormat';

function EveryWeek() {
  return (
    <Section space="sm" aria-labelledby="weekly-title" className="pt-10 lg:pt-12">
      <Container>
        <h2 id="weekly-title" className="mb-6 text-2xl">Every week</h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4">
          {serviceList().map((s) => (
            <li key={s.name} className="rounded-lg border border-line bg-surface p-5">
              <p className="text-sm font-semibold text-plum tnum">
                {s.day} · {s.time}{s.until ? `–${s.until}` : ''}
              </p>
              <h3 className="mt-2 text-lg font-semibold">{s.name}</h3>
              <p className="mt-1.5 text-[0.9375rem] text-body">{SERVICE_NOTES[s.name]}</p>
            </li>
          ))}
        </ul>
      </Container>
    </Section>
  );
}

function ComingUp() {
  const { data, isLoading, isError, refetch } = useQuery(upcomingEventsQuery());
  const [filter, setFilter] = useState('All');
  const kinds = useMemo(() => ['All', ...new Set((data ?? []).map(eventKind))], [data]);
  const shown = (data ?? []).filter((e) => filter === 'All' || eventKind(e) === filter);

  return (
    <Section space="sm" aria-labelledby="upcoming-title">
      <Container>
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <h2 id="upcoming-title" className="text-2xl">Coming up</h2>
          {kinds.length > 2 && (
            <div role="group" aria-label="Filter events" className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:px-0">
              {kinds.map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={filter === k}
                  onClick={() => setFilter(k)}
                  className={cn(
                    'min-h-10 shrink-0 rounded-md border px-4 text-[0.9375rem] font-medium',
                    filter === k ? 'border-plum bg-plum text-white' : 'border-line bg-surface text-ink hover:border-line-strong',
                  )}
                >
                  {k}
                </button>
              ))}
            </div>
          )}
        </div>
        {isLoading ? (
          <LoadingRegion label="Loading events" className="space-y-3">
            {[0, 1, 2].map((i) => <EventRowSkeleton key={i} />)}
          </LoadingRegion>
        ) : isError ? (
          <ErrorState action={<Button variant="secondary" onClick={() => refetch()}>Try again</Button>} />
        ) : shown.length === 0 ? (
          <EmptyState
            title="No special events right now."
            description="Join us at a weekly service. New conferences are announced here and on our social pages."
            action={<LinkButton to="/plan-your-visit" variant="secondary">Plan your visit</LinkButton>}
          />
        ) : (
          <ul className="space-y-3">
            {shown.map((e, i) => <li key={e.id}><EventRow event={e} emphasis={i === 0} /></li>)}
          </ul>
        )}
      </Container>
    </Section>
  );
}

function Past() {
  const { data } = useQuery(pastEventsQuery());
  if (!data?.length) return null; // Past events are a bonus; no empty state needed.
  return (
    <Section aria-labelledby="past-title" tone="surface">
      <Container>
        <SectionHeading id="past-title" title="Past events" />
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((e) => <li key={e.id}><PastEventCard event={e} /></li>)}
        </ul>
      </Container>
    </Section>
  );
}

const Events: React.FC = () => (
  <>
    <SEO page="/events" />
    <Section space="sm" className="border-b border-line bg-surface">
      <Container>
        <h1 className="text-3xl sm:text-4xl">Events and gatherings</h1>
        <p className="mt-3 max-w-2xl text-lg text-body">
          Weekly services, conferences and ministry gatherings. Register in a few seconds, no account needed.
        </p>
      </Container>
    </Section>
    <EveryWeek />
    <ComingUp />
    <Past />
  </>
);

export default Events;
