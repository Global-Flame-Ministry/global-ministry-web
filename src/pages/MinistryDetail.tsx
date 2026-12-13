import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import SEO from '../components/SEO';
import { ministryDetailQuery, ministryEventsQuery } from '../queries/public';
import { useAuth } from '../context/useAuthContext';
import { ministryMeta } from '../seo/meta';
import { cldSrcSet, cldUrl, isCloudinaryImage } from '../utils/cloudinary';
import { Container, Section } from '../components/ui/Layout';
import { LinkButton } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState, LoadingRegion, Skeleton } from '../components/ui/States';
import { PageHeader } from '../components/ui/Page';
import { EventRow, EventRowSkeleton, PastEventCard } from '../components/cards/EventCard';

// Must match the slug entered in the admin dashboard.
const HOUSE_OF_OPERA_SLUG = 'house-of-opera';

function Cover({ url, alt }: { url: string; alt: string }) {
  const cld = isCloudinaryImage(url);
  return (
    <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-subtle">
      <img
        src={cld ? cldUrl(url, { width: 800, height: 600, crop: 'fill' }) : url}
        srcSet={cld ? cldSrcSet(url, 800, { height: 600, crop: 'fill' }) : undefined}
        sizes="(min-width: 1024px) 520px, 100vw"
        alt={alt}
        className="absolute inset-0 size-full object-cover"
      />
    </div>
  );
}

function YouthHub() {
  const { isAuthenticated } = useAuth();
  return (
    <Card padding="lg">
      <h2 className="text-xl">Youth community</h2>
      <p className="mt-2 text-body">
        The members-only space for young people in House of Opera: content, events and community resources.
        {isAuthenticated ? '' : ' It needs a free Global Flame account.'}
      </p>
      <div className="mt-5 flex flex-wrap gap-3">
        {isAuthenticated ? (
          <LinkButton to="/youth">Enter the youth community</LinkButton>
        ) : (
          <>
            <LinkButton to="/login" state={{ from: '/youth' }}>Log in to enter</LinkButton>
            <LinkButton to="/register" variant="secondary">Create an account</LinkButton>
          </>
        )}
      </div>
    </Card>
  );
}

export default function MinistryDetail() {
  const { slug = '' } = useParams<{ slug: string }>();
  const ministry = useQuery({ ...ministryDetailQuery(slug), enabled: !!slug });
  const events = useQuery({ ...ministryEventsQuery(slug), enabled: !!slug });
  const [now] = useState(() => Date.now()); // fixed for the visit, so the split stays stable

  if (ministry.isLoading) {
    return (
      <Section>
        <Container>
          <LoadingRegion label="Loading ministry" className="space-y-4">
            <Skeleton className="h-12 w-2/3" />
            <Skeleton className="h-6 w-1/2" />
            <Skeleton className="aspect-[16/9] w-full" />
          </LoadingRegion>
        </Container>
      </Section>
    );
  }

  if (!ministry.data) {
    return (
      <Section>
        <SEO title="Ministry not found" description="This ministry page does not exist or has been removed." noindex />
        <Container>
          <EmptyState title="We couldn’t find that ministry." description="It may have been renamed." action={<LinkButton to="/ministries" variant="secondary">See all ministries</LinkButton>} />
        </Container>
      </Section>
    );
  }

  const m = ministry.data;
  const all = events.data ?? [];
  const live = all.filter((e) => !e.isCancelled && new Date(e.endDate).getTime() >= now).sort((a, b) => a.startDate.localeCompare(b.startDate));
  const past = all.filter((e) => new Date(e.endDate).getTime() < now).sort((a, b) => b.startDate.localeCompare(a.startDate)).slice(0, 3);

  return (
    <>
      <SEO {...ministryMeta(m)} />
      <PageHeader
        crumbs={[{ to: '/', label: 'Home' }, { to: '/ministries', label: 'Ministries' }]}
        crumbLabel={m.name}
        title={m.name}
        lead={m.shortDescription}
        aside={m.coverImageUrl ? <Cover url={m.coverImageUrl} alt="" /> : undefined}
      >
        {!!m.leaderName && (
          <div className="flex items-center gap-3">
            {!!m.leaderImageUrl && <img src={cldUrl(m.leaderImageUrl, { width: 96, height: 96, crop: 'fill' })} alt="" className="size-12 rounded-full object-cover" />}
            <p className="text-[0.9375rem] text-body">
              Led by <span className="font-semibold text-ink">{m.leaderName}</span>
              {!!m.leaderTitle && <span className="block text-sm text-muted">{m.leaderTitle}</span>}
            </p>
          </div>
        )}
      </PageHeader>

      <Section>
        <Container className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="space-y-14 lg:col-span-8">
            {!!m.description && (
              <section aria-labelledby="about-ministry">
                <h2 id="about-ministry" className="text-2xl sm:text-[1.75rem]">About {m.name}</h2>
                <p className="mt-4 max-w-[68ch] whitespace-pre-line text-body">{m.description}</p>
              </section>
            )}
            <section aria-labelledby="ministry-events">
              <h2 id="ministry-events" className="text-2xl sm:text-[1.75rem]">Coming up</h2>
              {events.isLoading ? (
                <LoadingRegion label="Loading events" className="mt-6 space-y-3">{[0, 1].map((i) => <EventRowSkeleton key={i} />)}</LoadingRegion>
              ) : live.length ? (
                <ul className="mt-6 space-y-3">{live.map((e, i) => <li key={e.id}><EventRow event={e} emphasis={i === 0} /></li>)}</ul>
              ) : (
                <p className="mt-4 text-body">Nothing announced yet. Our weekly services run as usual.</p>
              )}
              {past.length > 0 && (
                <>
                  <h3 className="mt-10 text-lg font-semibold">Past gatherings</h3>
                  <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{past.map((e) => <li key={e.id}><PastEventCard event={e} /></li>)}</ul>
                </>
              )}
              <LinkButton to="/events" variant="secondary" className="mt-8">See all events</LinkButton>
            </section>
            {slug === HOUSE_OF_OPERA_SLUG && <YouthHub />}
          </div>
          <aside className="space-y-6 lg:col-span-4">
            <Card padding="lg">
              <h2 className="text-xl">Get involved</h2>
              <p className="mt-2 text-body">Become part of something greater. Join this ministry and help make a difference in our community.</p>
              {m.contactEmail ? (
                <LinkButton href={`mailto:${m.contactEmail}`} className="mt-5">Email the ministry</LinkButton>
              ) : (
                <LinkButton to="/contact" className="mt-5">Contact us</LinkButton>
              )}
              {!!m.contactEmail && <p className="mt-3 break-all text-sm text-muted">{m.contactEmail}</p>}
            </Card>
            <LinkButton to="/ministries" variant="ghost" className="-ml-3">All ministries</LinkButton>
          </aside>
        </Container>
      </Section>
    </>
  );
}
