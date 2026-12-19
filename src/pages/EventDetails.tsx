import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { registrationSchema, type RegistrationForm } from '../utils/registrationSchema';
import SEO from '../components/SEO';
import { eventMeta } from '../seo/meta';
import { canonicalUrl } from '../seo/site';
import { eventApi } from '../api/eventApi';
import { getErrorMessage } from '../utils/apiError';
import { downloadIcs } from '../utils/calendar';
import { formatTime } from '../utils/dates';
import { eventDetailQuery } from '../queries/public';
import { Container, Eyebrow, Section } from '../components/ui/Layout';
import { Button, LinkButton } from '../components/ui/Button';
import { Card, Tag } from '../components/ui/Card';
import { TextField } from '../components/ui/Field';
import { EmptyState, LoadingRegion, Skeleton, SuccessState } from '../components/ui/States';
import { notify } from '../components/ui/notify';
import { Flyer } from '../components/cards/EventCard';
import { eventPath, eventWhen } from '../utils/eventFormat';
import type { EventDto } from '../types';
import TurnstileWidget from '../components/ui/TurnstileWidget';
import { useTurnstileReady } from '../security/useTurnstileReady';


type Status = 'cancelled' | 'past' | 'live' | 'upcoming';
const statusOf = (e: EventDto, now = Date.now()): Status => {
  if (e.isCancelled) return 'cancelled';
  if (new Date(e.endDate).getTime() < now) return 'past';
  if (new Date(e.startDate).getTime() <= now) return 'live';
  return 'upcoming';
};

function RegisterCard({ event }: { event: EventDto }) {
  const botReady = useTurnstileReady('event-registration');
  const [done, setDone] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting }, setError } = useForm<RegistrationForm>({
    resolver: zodResolver(registrationSchema),
    defaultValues: { fullName: '', email: '', phone: '' },
  });

  const onSubmit = async (v: RegistrationForm) => {
    try {
      const res = await eventApi.register(event.id, { fullName: v.fullName, email: v.email, phoneNumber: v.phone });
      if (res.data.isSuccess) setDone(v.email);
      else setError('root', { message: res.data.message || 'We couldn’t register you. Please try again.' });
    } catch (err) {
      // e.g. the event is full, or this email is already registered
      setError('root', { message: getErrorMessage(err, 'Something went wrong. Please try again.') });
    }
  };

  if (done) {
    return (
      <SuccessState
        title="You’re registered."
        description={`We’ve sent a confirmation to ${done}. See you there.`}
        action={<Button variant="secondary" size="sm" onClick={() => downloadIcs({ ...event, url: canonicalUrl(eventPath(event)) })}>Add to calendar</Button>}
      />
    );
  }

  const seatsLeft = event.maxRegistrations ? Math.max(0, event.maxRegistrations - (event.seatsTaken ?? 0)) : null;
  if (event.canRegister === false || seatsLeft === 0) {
    return (
      <Card padding="lg">
        <h2 className="text-xl font-semibold">Registration is full</h2>
        <p className="mt-2 text-body">Every seat has been taken. You’re still welcome at our weekly services.</p>
      </Card>
    );
  }

  return (
    <Card padding="lg">
      <h2 id="register-title" className="text-xl font-semibold">Register for free</h2>
      {seatsLeft !== null && seatsLeft <= 50 && <p className="mt-1 text-sm text-muted">{seatsLeft} seats left</p>}
      <form onSubmit={handleSubmit(onSubmit)} noValidate aria-labelledby="register-title" className="mt-5 space-y-4">
        <TextField label="Full name" autoComplete="name" required error={errors.fullName?.message} {...register('fullName')} />
        <TextField label="Email" type="email" autoComplete="email" inputMode="email" required error={errors.email?.message} {...register('email')} />
        <TextField label="Phone (WhatsApp)" hint="Optional. For reminders only." type="tel" autoComplete="tel" inputMode="tel" error={errors.phone?.message} {...register('phone')} />
        {!!errors.root?.message && <p role="alert" className="rounded-md bg-danger-tint px-3.5 py-2.5 text-sm font-medium text-danger">{errors.root.message}</p>}
        <TurnstileWidget action="event-registration" />
        <Button type="submit" block size="lg" loading={isSubmitting} disabled={!botReady}>Confirm registration</Button>
        <p className="text-sm text-muted">We’ll email your confirmation.</p>
      </form>
    </Card>
  );
}

function GiveCard({ event }: { event: EventDto }) {
  return (
    <Card padding="lg" className="bg-canvas">
      <h2 className="text-lg font-semibold">{event.donationLabel || 'Sow into this event'}</h2>
      <p className="mt-2 text-body">
        Online giving is coming soon. Until then, give by bank transfer and add “{event.title}” to the transfer note.
      </p>
      <LinkButton to="/give" variant="secondary" className="mt-5">Bank transfer details</LinkButton>
    </Card>
  );
}

function DetailSkeleton() {
  return (
    <Section space="sm">
      <Container>
        <LoadingRegion label="Loading the event" className="grid gap-10 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-10 w-4/5" />
            <Skeleton className="h-5 w-3/5" />
            <Skeleton className="h-24 w-full" />
          </div>
          <Skeleton className="aspect-[4/5] w-full rounded-lg lg:col-span-5" />
        </LoadingRegion>
      </Container>
    </Section>
  );
}

const EventDetails: React.FC = () => {
  const { slug = '' } = useParams<{ slug: string }>();
  const { data: event, isLoading } = useQuery({ ...eventDetailQuery(slug), enabled: !!slug });

  if (isLoading) return <DetailSkeleton />;
  if (!event) {
    return (
      <Section>
        <SEO title="Event not found" noindex />
        <Container size="narrow">
          <EmptyState
            layout="block"
            title="We couldn’t find that event."
            description="It may have ended or been removed. See what’s coming up."
            action={<LinkButton to="/events">All events</LinkButton>}
          />
        </Container>
      </Section>
    );
  }

  const status = statusOf(event);
  const time = formatTime(event.startDate, 'en-GB', { hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase();
  const multiDay = eventWhen(event).includes('–');
  const open = event.acceptsRegistrations && (status === 'upcoming' || status === 'live');
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(event.location || 'Global Flame Ministry, Jos')}`;

  return (
    <>
      <SEO {...eventMeta(event)} />
      <Section space="sm" className="border-b border-line bg-surface">
        <Container className="grid items-start gap-10 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-7">
            <Link to="/events" className="inline-flex min-h-11 items-center gap-1.5 text-[0.9375rem] font-medium text-plum underline-offset-4 hover:underline">
              <span aria-hidden="true">←</span> All events
            </Link>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Eyebrow>{event.ministryName || 'Church-wide'}</Eyebrow>
              {status === 'live' && <Tag tone="success">Happening now</Tag>}
              {status === 'cancelled' && <Tag tone="danger">Cancelled</Tag>}
              {status === 'past' && <Tag>Ended</Tag>}
            </div>
            <h1 className="mt-3 text-3xl sm:text-4xl">{event.title}</h1>
            {!!event.conferenceTheme && <p className="mt-3 text-xl text-body">{event.conferenceTheme}</p>}

            <dl className="mt-8 grid gap-6 sm:grid-cols-3">
              <div>
                <dt className="text-sm font-semibold text-muted">When</dt>
                <dd className="mt-1 text-ink"><time dateTime={event.startDate}>{eventWhen(event)}</time><br />{multiDay ? `From ${time} each day` : time}</dd>
              </div>
              <div>
                <dt className="text-sm font-semibold text-muted">Where</dt>
                <dd className="mt-1 text-ink">{event.location || 'Global Flame Ministry, Jos'}</dd>
              </div>
              <div>
                <dt className="text-sm font-semibold text-muted">Entry</dt>
                <dd className="mt-1 text-ink">Free{event.acceptsRegistrations ? ' · registration required' : ''}</dd>
              </div>
            </dl>

            {status !== 'past' && status !== 'cancelled' && (
              <div className="mt-8 flex flex-col gap-3 xs:flex-row">
                {!!open && <LinkButton href="#register" size="lg">Register now</LinkButton>}
                <Button
                  variant="secondary"
                  size="lg"
                  onClick={() => { if (!downloadIcs({ ...event, url: canonicalUrl(eventPath(event)) })) notify.error('Couldn’t create the calendar file'); }}
                >
                  Add to calendar
                </Button>
              </div>
            )}
          </div>
          <div className="lg:col-span-5">
            <Flyer event={event} width={480} priority className="mx-auto max-w-sm border border-line lg:max-w-none" />
          </div>
        </Container>
      </Section>

      <Section space="sm">
        <Container className="grid gap-10 lg:grid-cols-12 lg:gap-16">
          <div className="space-y-10 lg:col-span-7">
            {!!event.description && (
              <section aria-labelledby="about-title">
                <h2 id="about-title" className="text-2xl">About this event</h2>
                <p className="mt-4 whitespace-pre-line text-body">{event.description}</p>
              </section>
            )}
            {!!event.anchorScripture && (
              <figure className="rounded-lg bg-subtle p-6">
                <blockquote className="text-lg font-medium leading-relaxed text-ink">“{event.anchorScripture}”</blockquote>
                {!!event.anchorScriptureReference && <figcaption className="mt-3 text-sm text-muted">{event.anchorScriptureReference}</figcaption>}
              </figure>
            )}
            <section aria-labelledby="venue-title">
              <h2 id="venue-title" className="text-2xl">Venue</h2>
              <p className="mt-3 text-body">{event.location || 'Global Flame Ministry, Zarmaganda, Diye, off Rayfield Road, Jos'}</p>
              <LinkButton href={mapsUrl} variant="secondary" className="mt-4">Get directions</LinkButton>
            </section>
          </div>

          <aside id="register" className="scroll-mt-24 space-y-6 lg:col-span-5">
            {!!open && <RegisterCard event={event} />}
            {!!event.acceptsDonations && status !== 'cancelled' && <GiveCard event={event} />}
          </aside>
        </Container>
      </Section>
    </>
  );
};

export default EventDetails;
