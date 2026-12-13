import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import SEO from '../components/SEO';
import TestimonyModal from '../components/TestimonyModal';
import { sermonMeta } from '../seo/meta';
import { seriesPath } from '../utils/series';
import { isYouTubeUrl } from '../utils/youtube';
import { cldUrl } from '../utils/cloudinary';
import { CATEGORY_LABEL } from '../content/church';
import { sermonDetailQuery, seriesSermonsQuery } from '../queries/public';
import { Container, Section } from '../components/ui/Layout';
import { Button, LinkButton } from '../components/ui/Button';
import { Card, Tag } from '../components/ui/Card';
import { EmptyState, LoadingRegion, Skeleton } from '../components/ui/States';
import { VideoFacade } from '../components/ui/VideoFacade';
import { WhatsAppIcon } from '../components/ui/BrandIcons';
import { notify } from '../components/ui/notify';
import { cn } from '../components/ui/cn';
import { SermonThumb } from '../components/cards/SermonCard';
import { sermonDate, sermonPath } from '../utils/sermonFormat';
import type { SermonDto } from '../types';

function SeriesList({ sermon }: { sermon: SermonDto }) {
  const { data, isLoading } = useQuery({ ...seriesSermonsQuery(sermon.series), enabled: !!sermon.series });
  if (!sermon.series) return null;
  if (isLoading) {
    return (
      <LoadingRegion label="Loading the series" className="space-y-2">
        {[0, 1, 2].map((i) => <Skeleton key={i} className="h-16 w-full" />)}
      </LoadingRegion>
    );
  }
  const items = data ?? [];
  if (items.length < 2) return null;
  return (
    <nav aria-labelledby="series-title">
      <h2 id="series-title" className="mb-4 text-lg font-semibold">
        In this series <span className="font-normal text-muted">· {items.length}</span>
      </h2>
      <ol className="space-y-2">
        {items.map((s, i) => {
          const current = s.id === sermon.id;
          return (
            <li key={s.id}>
              <Link
                to={sermonPath(s)}
                aria-current={current ? 'page' : undefined}
                className={cn(
                  'flex items-center gap-3.5 rounded-lg border p-3 transition-colors',
                  current ? 'border-plum bg-plum-tint' : 'border-line bg-surface hover:border-line-strong',
                )}
              >
                <span
                  className={cn(
                    'inline-flex size-9 shrink-0 items-center justify-center rounded-md text-sm font-semibold tnum',
                    current ? 'bg-plum text-white' : 'bg-subtle text-ink',
                  )}
                >
                  {i + 1}
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-medium text-ink">{s.title}</span>
                  <span className="block text-sm text-muted">{current ? 'Now playing' : sermonDate(s)}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
      <Link to={seriesPath(sermon.series)} className="mt-4 inline-block text-[0.9375rem] font-semibold text-plum underline-offset-4 hover:underline">
        View the whole series
      </Link>
    </nav>
  );
}

function DetailSkeleton() {
  return (
    <Section space="sm">
      <Container>
        <LoadingRegion label="Loading the message" className="grid gap-10 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-8">
            <Skeleton className="aspect-video w-full rounded-lg" />
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-9 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </div>
          <div className="space-y-2 lg:col-span-4">
            {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-16 w-full" />)}
          </div>
        </LoadingRegion>
      </Container>
    </Section>
  );
}

const SermonDetail: React.FC = () => {
  const { slug = '' } = useParams<{ slug: string }>();
  const { data: sermon, isLoading } = useQuery({ ...sermonDetailQuery(slug), enabled: !!slug });
  const [testimony, setTestimony] = useState(false);

  if (isLoading) return <DetailSkeleton />;

  if (!sermon) {
    return (
      <Section>
        <SEO title="Message not found" noindex />
        <Container size="narrow">
          <EmptyState
            layout="block"
            title="We couldn’t find that message."
            description="It may have been moved or renamed. The archive has every published message."
            action={<LinkButton to="/sermons">Browse all messages</LinkButton>}
          />
        </Container>
      </Section>
    );
  }

  const share = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try { await navigator.share({ title: sermon.title, text: `${sermon.title} · ${sermon.speaker}`, url }); } catch { /* cancelled */ }
      return;
    }
    try { await navigator.clipboard.writeText(url); notify.success('Link copied'); } catch { notify.error('Couldn’t copy the link'); }
  };
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(`${sermon.title} · ${sermon.speaker}\n${window.location.href}`)}`;
  const label = CATEGORY_LABEL[sermon.category] ?? sermon.category;

  return (
    <>
      <SEO {...sermonMeta(sermon)} />
      <Section space="sm">
        <Container>
          <nav aria-label="Breadcrumb" className="mb-6 text-sm">
            <ol className="flex flex-wrap items-center gap-1.5 text-muted">
              <li><Link to="/sermons" className="text-plum underline-offset-4 hover:underline">Sermons</Link></li>
              {!!sermon.series && <>
                  <li aria-hidden="true">/</li>
                  <li><Link to={seriesPath(sermon.series)} className="text-plum underline-offset-4 hover:underline">{sermon.series}</Link></li>
                </>}
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="max-w-[16rem] truncate">{sermon.title}</li>
            </ol>
          </nav>

          <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
            <article className="lg:col-span-8">
              {sermon.videoUrl && isYouTubeUrl(sermon.videoUrl) ? (
                <VideoFacade url={sermon.videoUrl} title={sermon.title} poster={cldUrl(sermon.imageUrl, { width: 1280, height: 720, crop: 'fill' })} />
              ) : (
                <SermonThumb sermon={sermon} width={880} priority className="rounded-lg" />
              )}

              <p className="mt-6 text-xs font-semibold uppercase tracking-[0.1em] text-plum">
                {[sermon.series, label].filter(Boolean).join(' · ')}
              </p>
              <h1 className="mt-2 text-[2rem] leading-tight sm:text-3xl">{sermon.title}</h1>
              <p className="mt-3 text-body">
                {sermon.speaker}
                <span aria-hidden="true"> · </span>
                <time dateTime={sermon.sermonDate}>{sermonDate(sermon)}</time>
              </p>

              <div className="mt-6 flex flex-wrap gap-2.5">
                {!!sermon.audioUrl && (
                  <LinkButton href={sermon.audioUrl} variant="secondary" size="sm" download>
                    Download audio
                  </LinkButton>
                )}
                <LinkButton href={whatsapp} variant="secondary" size="sm" icon={<WhatsAppIcon className="size-4" />}>
                  Share on WhatsApp
                </LinkButton>
                <Button variant="secondary" size="sm" onClick={share}>Copy link</Button>
              </div>

              {!!sermon.audioUrl && (
                <Card variant="flat" padding="sm" className="mt-6">
                  <p className="mb-2 text-sm font-semibold text-ink">Listen</p>
                  <audio controls preload="none" src={sermon.audioUrl} className="w-full">
                    <a href={sermon.audioUrl}>Download the audio</a>
                  </audio>
                </Card>
              )}

              {!!(sermon.description || sermon.theme) && (
                <Card className="mt-8" padding="lg">
                  {!!sermon.theme && <Tag tone="plum" className="mb-4">{sermon.theme}</Tag>}
                  <h2 className="text-lg font-semibold">About this message</h2>
                  {!!sermon.description && <p className="mt-3 whitespace-pre-line text-body">{sermon.description}</p>}
                </Card>
              )}
            </article>

            <aside className="space-y-8 lg:col-span-4">
              <SeriesList sermon={sermon} />
              <Card padding="lg" className="bg-canvas">
                <h2 className="text-lg font-semibold">Was this message a blessing?</h2>
                <p className="mt-2 text-body">Share your testimony, or partner with the ministry.</p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <Button variant="secondary" onClick={() => setTestimony(true)}>Share a testimony</Button>
                  <LinkButton to="/give">Give</LinkButton>
                </div>
              </Card>
            </aside>
          </div>
        </Container>
      </Section>
      <TestimonyModal isOpen={testimony} onClose={() => setTestimony(false)} />
    </>
  );
};

export default SermonDetail;
