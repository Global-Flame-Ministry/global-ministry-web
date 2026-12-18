import { useState, type ReactNode } from 'react';
import { useQuery, type QueryKey } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import ResponsiveImage from '../components/ResponsiveImage';
import TestimonyModal from '../components/TestimonyModal';
import { responsive } from '../utils/responsiveImage';
import { serviceList } from '../utils/serviceTimes';
import { readChurchContact } from '../config/giving';
import { CHURCH } from '../seo/site';
import { BELIEFS, LEADERS, MANDATE, NEXT_STEPS, STORY, TAGLINE } from '../content/church';
import {
  featuredEventQuery,
  latestAnnouncementsQuery,
  latestBooksQuery,
  latestClipsQuery,
  latestPostsQuery,
  latestSermonsQuery,
  ministriesQuery,
  upcomingEventsQuery,
} from '../queries/public';
import { Container, Eyebrow, Section, SectionHeading } from '../components/ui/Layout';
import { ArrowLink, LinkButton } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Modal } from '../components/ui/Modal';
import { EmptyState, ErrorState, LoadingRegion } from '../components/ui/States';
import { Photo } from '../components/ui/Photo';
import { Reveal } from '../components/ui/Reveal';
import { MinistryCard } from '../components/cards/MinistryCard';
import { SermonCard, SermonCardSkeleton } from '../components/cards/SermonCard';
import { EventRow, EventRowSkeleton, Flyer } from '../components/cards/EventCard';
import { AnnouncementCard, BlogCard, BookCard, ClipCard, PreviewCardSkeleton } from '../components/cards/PreviewCards';
import type { EventDto } from '../types';
import { eventPath, eventWhen } from '../utils/eventFormat';

const MAPS_URL = 'https://www.google.com/maps/search/?api=1&query=Global+Flame+Ministry,+Zarmaganda,+Diye,+off+Rayfield+Road,+Jos';

function Hero() {
  const [film, setFilm] = useState(false);
  return (
    <section className="on-night relative isolate overflow-hidden bg-night text-on-night" aria-labelledby="hero-title">
      <ResponsiveImage
        image={responsive('auditoruimout.jpg')}
        alt=""
        priority
        sizes="100vw"
        className="absolute inset-0 -z-10 size-full object-cover"
        style={{ objectPosition: '35% 45%' }}
      />
      {/* Flat warm-black scrim so text passes contrast on any part of the photo. */}
      <div className="absolute inset-0 -z-10 bg-night/70" aria-hidden="true" />
      <Container className="flex min-h-[min(40rem,calc(100svh-var(--nav-h)))] flex-col justify-end pb-12 pt-24 sm:pb-16 lg:min-h-[38rem] lg:justify-center lg:pb-20">
        <div className="max-w-3xl">
          <Eyebrow className="mb-5">Jos, Nigeria · Since 1999</Eyebrow>
          <h1 id="hero-title" className="text-[2.625rem] leading-[1.04] text-on-night sm:text-4xl lg:text-[4.25rem]">
            {TAGLINE}
          </h1>
          <p className="mt-5 max-w-xl text-lg text-on-night/85 sm:text-xl sm:leading-relaxed">{MANDATE}</p>
          <div className="mt-8 flex flex-col gap-3 xs:flex-row xs:flex-wrap">
            <LinkButton to="/plan-your-visit" variant="on-night" size="lg">
              Plan your visit
            </LinkButton>
            <LinkButton to="/sermons" variant="on-night-outline" size="lg">
              Watch the latest message
            </LinkButton>
          </div>
          <button
            type="button"
            onClick={() => setFilm(true)}
            className="mt-6 inline-flex min-h-11 items-center gap-3 rounded-md text-[0.9375rem] font-semibold text-on-night/90 hover:text-white"
          >
            <span className="inline-flex size-9 items-center justify-center rounded-full border border-on-night/40" aria-hidden="true">
              <svg viewBox="0 0 24 24" className="ml-0.5 size-4" fill="currentColor"><path d="M8 5.5v13a.5.5 0 0 0 .77.42l10.2-6.5a.5.5 0 0 0 0-.84L8.77 5.08A.5.5 0 0 0 8 5.5Z" /></svg>
            </span>
            Watch a minute inside Global Flame
          </button>
        </div>
      </Container>
      <Modal open={film} onClose={() => setFilm(false)} title="Inside Global Flame" size="lg">
        {/* The 1.2 MB film loads only here, after the visitor asks for it. */}
        <video src="/assets/home-bg.mp4" controls autoPlay playsInline className="aspect-video w-full rounded-md bg-night" />
      </Modal>
    </section>
  );
}

function ServiceStrip() {
  return (
    <section aria-labelledby="times-title" className="border-b border-line bg-surface">
      <Container className="py-6 lg:py-8">
        <h2 id="times-title" className="sr-only">Service times</h2>
        <ul className="grid grid-cols-2 gap-x-6 gap-y-5 lg:grid-cols-4 lg:divide-x lg:divide-line">
          {serviceList().map((s, i) => (
            <li key={s.name} className={i > 0 ? 'lg:pl-6' : undefined}>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">{s.day}</p>
              <p className="mt-1 font-semibold text-ink">{s.name}</p>
              <p className="text-[0.9375rem] text-body tnum">{s.time}</p>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/** "See all …" button under each Home preview: one obvious way to the full page. */
function SeeAll({ to, children }: { to: string; children: ReactNode }) {
  return (
    <div className="mt-8">
      <LinkButton to={to} variant="secondary">{children}</LinkButton>
    </div>
  );
}

function FeaturedEventCard({ event }: { event: EventDto }) {
  const canRegister = event.acceptsRegistrations && event.canRegister !== false;
  return (
    <Card padding="none" className="grid overflow-hidden sm:grid-cols-[minmax(0,14rem)_1fr] lg:grid-cols-[minmax(0,18rem)_1fr]">
      <div className="bg-subtle p-4 sm:p-5">
        <Flyer event={event} width={320} className="mx-auto max-w-[14rem] sm:max-w-none" />
      </div>
      <div className="flex flex-col justify-center p-6 sm:p-8 lg:p-10">
        <p className="text-xs font-semibold uppercase tracking-[0.1em] text-plum">{event.ministryName || 'Church-wide'}</p>
        <h3 className="mt-2 text-2xl sm:text-[2rem] sm:leading-tight">{event.title}</h3>
        {!!event.conferenceTheme && <p className="mt-2 text-lg text-body">{event.conferenceTheme}</p>}
        <p className="mt-3 text-[0.9375rem] text-muted">
          <time dateTime={event.startDate}>{eventWhen(event)}</time>
          {!!event.location && <><span aria-hidden="true"> · </span>{event.location}</>}
        </p>
        <div className="mt-6">
          <LinkButton to={eventPath(event)}>{canRegister ? 'Register free' : 'See details'}</LinkButton>
        </div>
      </div>
    </Card>
  );
}

/** The pinned (or next) event as a large card, then up to three more as rows. */
function ComingUp() {
  const featured = useQuery(featuredEventQuery());
  const upcoming = useQuery(upcomingEventsQuery());
  const loading = featured.isLoading || upcoming.isLoading;
  const lead = featured.data ?? null;
  const rest = (upcoming.data ?? []).filter((e) => e.id !== lead?.id).slice(0, 3);
  return (
    <Section space="sm" aria-labelledby="events-title">
      <Container>
        <SectionHeading id="events-title" title="Coming up" lead="Conferences, gatherings and special services." />
        {loading ? (
          <LoadingRegion label="Loading events" className="space-y-3">
            {[0, 1, 2].map((i) => <EventRowSkeleton key={i} />)}
          </LoadingRegion>
        ) : !lead && !rest.length ? (
          <Card padding="lg">
            <p className="font-semibold text-ink">No special events on the calendar right now.</p>
            <p className="mt-1 text-body">Our weekly services run as usual. New conferences and gatherings appear here first.</p>
          </Card>
        ) : (
          <div className="space-y-4">
            {!!lead && <FeaturedEventCard event={lead} />}
            {rest.length > 0 && (
              <ul className="space-y-3">
                {rest.map((e) => <li key={e.id}><EventRow event={e} /></li>)}
              </ul>
            )}
          </div>
        )}
        <SeeAll to="/events">See all events</SeeAll>
      </Container>
    </Section>
  );
}

type PreviewProps<T> = {
  id: string;
  title: string;
  lead?: string;
  query: { queryKey: QueryKey; queryFn: () => Promise<T[]> };
  render: (item: T) => ReactNode;
  itemKey: (item: T) => string | number;
  seeAll: { to: string; label: string };
  tone?: 'canvas' | 'surface';
  media?: boolean;
  cols?: string;
};

/**
 * Up to three of the newest items in an area, with a button to its full page. Hidden until there
 * is something to show (and if the request fails), so Home never shows an empty box.
 */
function HomePreview<T>({ id, title, lead, query, render, itemKey, seeAll, tone = 'canvas', media = true, cols = 'md:grid-cols-3' }: PreviewProps<T>) {
  const { data, isLoading } = useQuery(query);
  if (!isLoading && !data?.length) return null;
  return (
    <Section tone={tone} aria-labelledby={id} className="border-t border-line">
      <Container>
        <SectionHeading id={id} title={title} lead={lead} />
        {isLoading ? (
          <LoadingRegion label={`Loading ${title.toLowerCase()}`} className={`grid gap-4 ${cols} lg:gap-6`}>
            {[0, 1, 2].map((i) => <PreviewCardSkeleton key={i} media={media} />)}
          </LoadingRegion>
        ) : (
          <Reveal as="ul" stagger className={`grid gap-4 ${cols} lg:gap-6`}>
            {data!.map((item) => <li key={itemKey(item)}>{render(item)}</li>)}
          </Reveal>
        )}
        <SeeAll to={seeAll.to}>{seeAll.label}</SeeAll>
      </Container>
    </Section>
  );
}

function NextSteps() {
  const [testimony, setTestimony] = useState(false);
  const cardCls = 'group flex h-full flex-col rounded-lg border border-line bg-surface p-5 text-left transition-colors hover:border-line-strong sm:p-6';
  return (
    <Section space="sm" aria-labelledby="steps-title">
      <Container>
        <h2 id="steps-title" className="sr-only">How can we help?</h2>
        <Reveal as="ul" stagger className="grid grid-cols-1 gap-3 xs:grid-cols-2 lg:grid-cols-4 lg:gap-4">
          {NEXT_STEPS.map((s) => {
            const inner = (
              <>
                <span className="font-semibold text-ink group-hover:text-plum">{s.title}</span>
                <span className="mt-1.5 text-[0.9375rem] text-body">{s.body}</span>
                <span aria-hidden="true" className="mt-auto pt-4 text-plum transition-transform group-hover:translate-x-0.5">→</span>
              </>
            );
            return (
              <li key={s.title}>
                {s.title === 'Share a testimony' ? (
                  <button type="button" onClick={() => setTestimony(true)} className={`${cardCls} w-full`}>{inner}</button>
                ) : (
                  <Link to={s.to} className={cardCls}>{inner}</Link>
                )}
              </li>
            );
          })}
        </Reveal>
      </Container>
      <TestimonyModal isOpen={testimony} onClose={() => setTestimony(false)} />
    </Section>
  );
}

function LatestMessages() {
  const { data, isLoading, isError, refetch } = useQuery(latestSermonsQuery(3));
  return (
    <Section aria-labelledby="messages-title" tone="surface">
      <Container>
        <SectionHeading
          id="messages-title"
          title="The Word, for this season"
          lead="Recent messages from Power Service, Morning Glory and our conferences."
        />
        {isLoading ? (
          <LoadingRegion label="Loading messages" className="grid gap-4 md:grid-cols-3">
            {[0, 1, 2].map((i) => <SermonCardSkeleton key={i} />)}
          </LoadingRegion>
        ) : isError ? (
          <ErrorState action={<button type="button" onClick={() => refetch()} className="font-semibold text-plum underline underline-offset-4">Try again</button>} />
        ) : !data?.length ? (
          <EmptyState
            title="New messages are on their way."
            description="Watch past services on our YouTube channel in the meantime."
            action={<LinkButton href={CHURCH.social[2]} variant="secondary">Open YouTube</LinkButton>}
          />
        ) : (
          <Reveal as="ul" stagger className="grid gap-4 md:grid-cols-3 lg:gap-6">
            {data.map((s, i) => (
              <li key={s.id} className={i > 0 ? 'md:block' : undefined}>
                {/* Phones: the newest is large, the next two are compact rows. */}
                <div className={i > 0 ? 'hidden md:block' : undefined}><SermonCard sermon={s} /></div>
                {i > 0 && <div className="md:hidden"><SermonCard sermon={s} layout="row" /></div>}
              </li>
            ))}
          </Reveal>
        )}
        <SeeAll to="/sermons">See all messages</SeeAll>
      </Container>
    </Section>
  );
}

function Story() {
  return (
    <Section space="lg" aria-labelledby="story-title">
      <Container className="grid items-center gap-10 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-6">
          <Photo
            image={responsive('dadandmum.jpg')}
            alt={`${LEADERS.senior.name} and ${LEADERS.co.name}`}
            sizes="(min-width: 1024px) 600px, 100vw"
            ratio="aspect-[4/3]"
            position="50% 25%"
          />
          <p className="mt-3 text-sm text-muted">{LEADERS.senior.name} and {LEADERS.co.name}</p>
        </div>
        <div className="lg:col-span-6">
          <Eyebrow className="mb-3">Our story</Eyebrow>
          <h2 id="story-title" className="text-2xl sm:text-[2.25rem] sm:leading-[1.15]">A global mandate, birthed in prayer.</h2>
          <p className="mt-5 text-body">{STORY}</p>
          <figure className="mt-8 border-l-2 border-plum pl-5">
            <blockquote className="text-xl font-medium leading-snug tracking-[-0.01em] text-ink">
              “The strength of your victory is tied to the strength of your personal altar.”
            </blockquote>
            <figcaption className="mt-3 text-sm text-muted">{LEADERS.senior.name}</figcaption>
          </figure>
          <div className="mt-8 flex flex-wrap gap-x-8 gap-y-3">
            <ArrowLink to="/our-story">Read our story</ArrowLink>
            <ArrowLink to="/senior-pastor">Meet our pastors</ArrowLink>
          </div>
        </div>
      </Container>
    </Section>
  );
}

function Beliefs() {
  return (
    <Section aria-labelledby="beliefs-title" className="border-t border-line">
      <Container className="grid gap-10 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-4">
          <h2 id="beliefs-title" className="text-2xl sm:text-[2.25rem] sm:leading-[1.15]">Built on an unshakeable foundation</h2>
          <p className="mt-4 text-body">Nine core convictions shape how we worship, teach and live. Here are four.</p>
          <ArrowLink to="/core-beliefs" className="mt-6">See all nine</ArrowLink>
        </div>
        <Reveal as="ol" stagger className="grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:col-span-8">
          {BELIEFS.map((b, i) => (
            <li key={b.title} className="border-t border-line pt-5">
              <p className="text-sm font-semibold text-muted tnum">0{i + 1}</p>
              <h3 className="mt-2 text-lg font-semibold">{b.title}</h3>
              <p className="mt-1.5 text-body">{b.body}</p>
            </li>
          ))}
        </Reveal>
      </Container>
    </Section>
  );
}

/**
 * Ministries (departments) as published in admin, in admin's display order: up to three, then
 * "See all". Hidden until at least one is published, like the other Home previews.
 */
function Ministries() {
  const { data, isLoading } = useQuery(ministriesQuery());
  const items = (data ?? []).slice(0, 3);
  if (!isLoading && !items.length) return null;
  const cols = items.length >= 3 ? 'md:grid-cols-2 lg:grid-cols-3' : 'md:grid-cols-2';
  return (
    <Section tone="surface" aria-labelledby="ministries-title">
      <Container>
        <SectionHeading
          id="ministries-title"
          title="Find your place to belong"
          lead="Every arm of Global Flame is a vital part of our mission."
        />
        {isLoading ? (
          <LoadingRegion label="Loading ministries" className="grid gap-6 md:grid-cols-2">
            {[0, 1].map((i) => <PreviewCardSkeleton key={i} />)}
          </LoadingRegion>
        ) : (
          <Reveal as="ul" stagger className={`grid gap-6 ${cols}`}>
            {items.map((m) => <li key={m.id}><MinistryCard ministry={m} headingAs="h3" /></li>)}
          </Reveal>
        )}
        <SeeAll to="/ministries">See all ministries</SeeAll>
      </Container>
    </Section>
  );
}

function GiveAndVisit() {
  const contact = readChurchContact(import.meta.env);
  return (
    <Section tone="surface" space="lg" aria-labelledby="visit-title">
      <Container className="grid gap-12 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-7">
          <h2 id="visit-title" className="text-2xl sm:text-[2.25rem] sm:leading-[1.15]">You’re welcome here</h2>
          <p className="mt-4 max-w-xl text-body">
            Come as you are. Join us for Power Service on Tuesday or Morning Glory on Saturday.
          </p>
          <dl className="mt-8 grid gap-6 sm:grid-cols-2">
            <div>
              <dt className="text-sm font-semibold text-muted">Address</dt>
              <dd className="mt-1 text-ink">{CHURCH.streetAddress.replace('Off', 'off')}, {CHURCH.locality}, {CHURCH.region}</dd>
            </div>
            <div>
              <dt className="text-sm font-semibold text-muted">Call{contact.whatsappHref ? ' or WhatsApp' : ''}</dt>
              <dd className="mt-1"><a href={contact.phoneHref} className="text-ink underline decoration-line-strong underline-offset-4 hover:decoration-plum">{contact.phoneDisplay}</a></dd>
            </div>
            <div>
              <dt className="text-sm font-semibold text-muted">Email</dt>
              <dd className="mt-1"><a href={`mailto:${contact.email}`} className="break-all text-ink underline decoration-line-strong underline-offset-4 hover:decoration-plum">{contact.email}</a></dd>
            </div>
          </dl>
          <div className="mt-8 flex flex-col gap-3 xs:flex-row">
            <LinkButton href={MAPS_URL} size="lg">Get directions</LinkButton>
            <LinkButton to="/plan-your-visit" variant="secondary" size="lg">Plan your visit</LinkButton>
          </div>
          <div className="mt-8 max-w-xl">
            <Photo image={responsive('auditorium.jpg')} alt="The Global Flame auditorium at night" sizes="(min-width: 1024px) 640px, 100vw" ratio="aspect-[16/9]" />
          </div>
        </div>

        <aside aria-labelledby="give-title" className="lg:col-span-5">
          <Card padding="lg" className="bg-canvas">
            <Eyebrow>Partner with us</Eyebrow>
            <h2 id="give-title" className="mt-2 text-xl">Give tithes, offerings and seeds</h2>
            <p className="mt-3 text-body">
              Online giving by card, bank transfer and USSD is coming soon. Until then you can give by bank transfer; the
              details are on the Give page.
            </p>
            <LinkButton to="/give" className="mt-6">How to give</LinkButton>
          </Card>
        </aside>
      </Container>
    </Section>
  );
}

const Home: React.FC = () => (
  <>
    <SEO page="/" />
    <Hero />
    <ServiceStrip />
    <ComingUp />
    <NextSteps />
    <LatestMessages />
    <HomePreview
      id="clips-title"
      title="Short clips"
      lead="A minute of the Word for your day."
      query={latestClipsQuery(3)}
      itemKey={(c) => c.id}
      render={(c) => <ClipCard clip={c} />}
      seeAll={{ to: '/clips', label: 'See all clips' }}
    />
    <Story />
    <Beliefs />
    <Ministries />
    <HomePreview
      id="blog-title"
      title="From the blog"
      lead="Conference reports, teachings and stories from the family."
      query={latestPostsQuery(3)}
      itemKey={(p) => p.id}
      render={(p) => <BlogCard post={p} />}
      seeAll={{ to: '/blog', label: 'See all posts' }}
    />
    <HomePreview
      id="announcements-title"
      title="Announcements"
      query={latestAnnouncementsQuery(3)}
      itemKey={(a) => a.id}
      render={(a) => <AnnouncementCard item={a} />}
      seeAll={{ to: '/announcements', label: 'See all announcements' }}
      tone="surface"
      media={false}
    />
    <HomePreview
      id="books-title"
      title="Books"
      lead="Teaching from our pastors, to read at home."
      query={latestBooksQuery(3)}
      itemKey={(b) => b.id}
      render={(b) => <BookCard book={b} />}
      seeAll={{ to: '/books', label: 'See all books' }}
      cols="grid-cols-2 md:grid-cols-3 lg:max-w-4xl"
    />
    <GiveAndVisit />
  </>
);

export default Home;
