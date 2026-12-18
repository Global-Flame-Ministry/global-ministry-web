import { useQuery } from '@tanstack/react-query';
import SEO from '../components/SEO';
import { ministriesQuery } from '../queries/public';
import { MinistryCard } from '../components/cards/MinistryCard';
import { Container, Section } from '../components/ui/Layout';
import { Button, LinkButton } from '../components/ui/Button';
import { EmptyState, ErrorState, LoadingRegion } from '../components/ui/States';
import { PageHeader } from '../components/ui/Page';
import { PreviewCardSkeleton } from '../components/cards/PreviewCards';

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
              {ministries.map((m) => <li key={m.id}><MinistryCard ministry={m} /></li>)}
            </ul>
          )}
        </Container>
      </Section>
    </>
  );
}
