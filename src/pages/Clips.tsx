import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import SEO from '../components/SEO';
import ClipPlayer from '../components/ClipPlayer';
import { heroApi } from '../api/heroApi';
import { getPosterUrl } from '../utils/media';
import type { HeroSlide } from '../types';
import { Container, Section } from '../components/ui/Layout';
import { Button, LinkButton } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { EmptyState, ErrorState, LoadingRegion } from '../components/ui/States';
import { PageHeader } from '../components/ui/Page';
import { PreviewCardSkeleton } from '../components/cards/PreviewCards';
import { CHURCH } from '../seo/site';

function ClipTile({ clip, onPlay }: { clip: HeroSlide; onPlay: () => void }) {
  const poster = clip.mediaType === 'Video' ? getPosterUrl(clip.url) : clip.url;
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-lg border border-line bg-surface">
      <button type="button" onClick={onPlay} className="group relative block aspect-video w-full overflow-hidden bg-night">
        {poster ? (
          <img src={poster} alt="" loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />
        ) : (
          <video src={`${clip.url}#t=1`} preload="metadata" muted playsInline className="absolute inset-0 size-full object-cover" />
        )}
        <span className="absolute inset-0 flex items-center justify-center">
          <span className="inline-flex size-14 items-center justify-center rounded-full bg-night/75 text-white ring-1 ring-white/40 transition-transform group-hover:scale-105" aria-hidden="true">
            <svg viewBox="0 0 24 24" className="ml-0.5 size-6" fill="currentColor"><path d="M8 5.5v13a.5.5 0 0 0 .77.42l10.2-6.5a.5.5 0 0 0 0-.84L8.77 5.08A.5.5 0 0 0 8 5.5Z" /></svg>
          </span>
        </span>
        <span className="sr-only">Play {clip.title || 'clip'}</span>
      </button>
      <div className="flex flex-1 flex-col p-5">
        <h2 className="text-lg font-semibold leading-snug tracking-[-0.01em]">{clip.title || 'Short clip'}</h2>
        {!!clip.subtitle && <p className="mt-1.5 line-clamp-2 text-[0.9375rem] text-body">{clip.subtitle}</p>}
        {!!clip.slug && (
          <LinkButton to={`/clips/${clip.slug}`} variant="secondary" size="sm" className="mt-auto self-start">
            {clip.hasWriteUp ? 'Watch and read' : 'Open'}
            <span className="sr-only">: {clip.title}</span>
          </LinkButton>
        )}
      </div>
    </article>
  );
}

export default function Clips() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['clips', 'all'],
    queryFn: () => heroApi.getClips().then((r) => r.data.data ?? []),
  });
  const [active, setActive] = useState<HeroSlide | null>(null);
  const clips = data ?? [];

  return (
    <>
      <SEO page="/clips" />
      <PageHeader
        crumbs={[{ to: '/', label: 'Home' }]}
        crumbLabel="Short clips"
        title="Short clips"
        lead="Bite-sized moments of worship, teaching and life at Global Flame."
      />
      <Section>
        <Container>
          {isLoading ? (
            <LoadingRegion label="Loading clips" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }, (_, i) => <PreviewCardSkeleton key={i} />)}
            </LoadingRegion>
          ) : isError ? (
            <ErrorState action={<Button variant="secondary" onClick={() => refetch()}>Try again</Button>} />
          ) : !clips.length ? (
            <EmptyState
              title="New clips are on their way."
              description="Watch past services on our YouTube channel in the meantime."
              action={<LinkButton href={CHURCH.social[2]} variant="secondary">Open YouTube</LinkButton>}
            />
          ) : (
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {clips.map((c) => <li key={c.id}><ClipTile clip={c} onPlay={() => setActive(c)} /></li>)}
            </ul>
          )}
        </Container>
      </Section>
      <Modal
        open={!!active}
        onClose={() => setActive(null)}
        title={active?.title || 'Short clip'}
        description={active?.subtitle || undefined}
        size="lg"
        footer={active?.slug ? <LinkButton to={`/clips/${active.slug}`} variant="secondary" onClick={() => setActive(null)}>{active.hasWriteUp ? 'Watch and read' : 'Open the clip page'}</LinkButton> : undefined}
      >
        {!!active && <ClipPlayer src={active.url} title={active.title} />}
      </Modal>
    </>
  );
}
