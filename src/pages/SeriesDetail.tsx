import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import SEO from '../components/SEO';
import { sermonFacetsQuery } from '../queries/public';
import { seriesMeta } from '../seo/meta';
import { seriesSlug as slugify } from '../utils/series';
import { sermonDate, sermonPath } from '../utils/sermonFormat';
import { Container, Section } from '../components/ui/Layout';
import { Button, LinkButton } from '../components/ui/Button';
import { EmptyState, LoadingRegion } from '../components/ui/States';
import { PageHeader } from '../components/ui/Page';
import { SermonCard, SermonCardSkeleton } from '../components/cards/SermonCard';

const STEP = 9;

export default function SeriesDetail() {
  const { seriesSlug = '' } = useParams<{ seriesSlug: string }>();
  const { data, isLoading } = useQuery(sermonFacetsQuery());
  const [shown, setShown] = useState(STEP);

  const series = useMemo(() => {
    const inSeries = (data ?? []).filter((s) => s.series && slugify(s.series) === seriesSlug);
    if (!inSeries.length) return null;
    const sorted = inSeries.slice().sort((a, b) => a.sermonDate.localeCompare(b.sermonDate));
    return { name: sorted[0].series, theme: sorted.find((s) => s.theme)?.theme ?? null, sermons: sorted };
  }, [data, seriesSlug]);

  if (isLoading) {
    return (
      <Section>
        <Container>
          <LoadingRegion label="Loading series" className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => <SermonCardSkeleton key={i} />)}
          </LoadingRegion>
        </Container>
      </Section>
    );
  }

  if (!series) {
    return (
      <Section>
        <SEO title="Series not found" description="This sermon series does not exist." noindex />
        <Container>
          <EmptyState title="We couldn’t find that series." description="It may have been renamed." action={<LinkButton to="/sermons" variant="secondary">Browse all messages</LinkButton>} />
        </Container>
      </Section>
    );
  }

  const first = series.sermons[0];
  const last = series.sermons[series.sermons.length - 1];
  const range = first.sermonDate === last.sermonDate ? sermonDate(first) : `${sermonDate(first)} – ${sermonDate(last)}`;

  return (
    <>
      <SEO {...seriesMeta(seriesSlug, series.name)} />
      <PageHeader
        crumbs={[{ to: '/', label: 'Home' }, { to: '/sermons', label: 'Sermons' }]}
        crumbLabel={series.name}
        eyebrow="Series"
        title={series.name}
        lead={series.theme ?? undefined}
      >
        <p className="text-[0.9375rem] text-muted">
          {series.sermons.length} {series.sermons.length === 1 ? 'message' : 'messages'}
          <span aria-hidden="true"> · </span>
          {range}
        </p>
        <LinkButton to={sermonPath(first)} className="mt-5">Play from session 1</LinkButton>
      </PageHeader>
      <Section>
        <Container>
          <ol className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {series.sermons.slice(0, shown).map((s, i) => (
              <li key={s.id}>
                <p className="mb-2 text-sm font-semibold text-muted tnum">Session {String(i + 1).padStart(2, '0')}</p>
                <SermonCard sermon={s} />
              </li>
            ))}
          </ol>
          {shown < series.sermons.length && (
            <div className="mt-10 text-center">
              <Button variant="secondary" onClick={() => setShown((n) => n + STEP)}>Show more messages</Button>
            </div>
          )}
        </Container>
      </Section>
    </>
  );
}
