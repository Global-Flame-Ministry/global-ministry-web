import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import SEO from '../components/SEO';
import { ministriesQuery } from '../queries/public';
import type { MinistryResponseDto } from '../types';
import { cldSrcSet, cldUrl, isCloudinaryImage } from '../utils/cloudinary';
import { Container, Section } from '../components/ui/Layout';
import { Button, LinkButton } from '../components/ui/Button';
import { EmptyState, ErrorState, LoadingRegion } from '../components/ui/States';
import { PageHeader } from '../components/ui/Page';
import { PreviewCardSkeleton } from '../components/cards/PreviewCards';

function MinistryCard({ m }: { m: MinistryResponseDto }) {
  const cld = isCloudinaryImage(m.coverImageUrl);
  return (
    <Link to={`/ministries/${m.slug}`} className="group flex h-full flex-col overflow-hidden rounded-lg border border-line bg-surface transition-colors hover:border-line-strong">
      <div className="relative aspect-[3/2] bg-subtle">
        {!!m.coverImageUrl && (
          <img
            src={cld ? cldUrl(m.coverImageUrl, { width: 720, height: 480, crop: 'fill' }) : m.coverImageUrl}
            srcSet={cld ? cldSrcSet(m.coverImageUrl, 720, { height: 480, crop: 'fill' }) : undefined}
            sizes="(min-width: 1024px) 600px, 100vw"
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute inset-0 size-full object-cover"
          />
        )}
      </div>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <h2 className="text-xl font-semibold leading-snug group-hover:text-plum">{m.name}</h2>
        <p className="mt-2 text-body">{m.shortDescription}</p>
        {!!m.leaderName && (
          <p className="mt-auto pt-4 text-sm text-muted">
            Led by <span className="font-medium text-ink">{m.leaderName}</span>{m.leaderTitle ? `, ${m.leaderTitle}` : ''}
          </p>
        )}
      </div>
    </Link>
  );
}

export default function Ministries() {
  const { data, isLoading, isError, refetch } = useQuery(ministriesQuery());
  const ministries = data ?? [];
  return (
    <>
      <SEO page="/ministries" />
      <PageHeader
        crumbs={[{ to: '/', label: 'Home' }]}
        crumbLabel="Ministries"
        eyebrow="Impact and service"
        title="Find your place to belong"
        lead="Every arm of Global Flame is a vital part of our mission. Discover where you fit in the family."
      />
      <Section>
        <Container>
          {isLoading ? (
            <LoadingRegion label="Loading ministries" className="grid gap-6 md:grid-cols-2">
              {[0, 1].map((i) => <PreviewCardSkeleton key={i} />)}
            </LoadingRegion>
          ) : isError ? (
            <ErrorState action={<Button variant="secondary" onClick={() => refetch()}>Try again</Button>} />
          ) : !ministries.length ? (
            <EmptyState
              title="Our ministry pages are being set up."
              description="Every arm is a vital part of our mission. Get in touch to find where you belong."
              action={<LinkButton to="/contact" variant="secondary">Get in touch</LinkButton>}
            />
          ) : (
            <ul className="grid gap-6 md:grid-cols-2">
              {ministries.map((m) => <li key={m.id}><MinistryCard m={m} /></li>)}
            </ul>
          )}
        </Container>
      </Section>
    </>
  );
}
