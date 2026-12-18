import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import SEO from '../components/SEO';
import ClipPlayer from '../components/ClipPlayer';
import { getClipPoster } from '../utils/clipPoster';
import ContentBlock from '../components/blog/ContentBlock';
import ShareButtons from '../components/blog/ShareButtons';
import { heroApi } from '../api/heroApi';
import { clipMeta } from '../seo/meta';
import { canonicalUrl } from '../seo/site';
import { Container, Section } from '../components/ui/Layout';
import { LinkButton } from '../components/ui/Button';
import { EmptyState, LoadingRegion, Skeleton } from '../components/ui/States';
import { Breadcrumbs } from '../components/ui/Page';
import { ClipCard } from '../components/cards/PreviewCards';

export default function ClipDetail() {
  const { slug } = useParams<{ slug: string }>();
  const clip = useQuery({
    queryKey: ['clips', 'detail', slug],
    queryFn: async () => {
      const res = await heroApi.getClipBySlug(slug!);
      return res.data.isSuccess ? res.data.data ?? null : null;
    },
    enabled: !!slug,
  });
  const all = useQuery({
    queryKey: ['clips', 'all'],
    queryFn: () => heroApi.getClips().then((r) => r.data.data ?? []),
  });

  if (clip.isLoading) {
    return (
      <Section>
        <Container>
          <LoadingRegion label="Loading clip" className="mx-auto max-w-3xl space-y-4">
            <Skeleton className="aspect-video w-full" />
            <Skeleton className="h-10 w-3/4" />
          </LoadingRegion>
        </Container>
      </Section>
    );
  }

  if (!clip.data) {
    return (
      <Section>
        <SEO title="Clip not found" description="This clip does not exist or is no longer available." noindex />
        <Container>
          <EmptyState
            title="We couldn’t find that clip."
            description="It may have been moved or removed."
            action={<LinkButton to="/clips" variant="secondary">See all clips</LinkButton>}
          />
        </Container>
      </Section>
    );
  }

  const c = clip.data;
  const s = c.slug || slug || '';
  const more = (all.data ?? []).filter((x) => x.slug && x.slug !== c.slug).slice(0, 3);
  const blocks = (c.contentBlocks ?? []).slice().sort((a, b) => a.displayOrder - b.displayOrder);

  return (
    <>
      <SEO {...clipMeta({ ...c, slug: s }, c.url ? getClipPoster(c.url) : undefined)} />
      <Section space="sm">
        <Container>
          <div className="mx-auto max-w-3xl">
            <Breadcrumbs items={[{ to: '/', label: 'Home' }, { to: '/clips', label: 'Short clips' }]} current={c.title || 'Clip'} />
            <ClipPlayer src={c.url} title={c.title} />
            <h1 className="mt-8 text-[2rem] leading-[1.12] break-words sm:text-4xl">{c.title || 'Short clip'}</h1>
            {!!c.subtitle && <p className="mt-3 text-lg text-body break-words sm:text-xl sm:leading-relaxed">{c.subtitle}</p>}
            {blocks.length > 0 && <div className="mt-10">{blocks.map((b) => <ContentBlock key={b.id} block={b} />)}</div>}
            <div className="mt-12 border-t border-line pt-8">
              <ShareButtons
                url={canonicalUrl(`/clips/${s}`)}
                title={c.title ?? 'Short clip'}
                status={{ videoUrl: c.url, posterUrl: c.url ? getClipPoster(c.url) : undefined }}
              />
            </div>
          </div>
        </Container>
      </Section>
      {more.length > 0 && (
        <Section tone="surface" className="border-t border-line" aria-labelledby="more-clips">
          <Container>
            <h2 id="more-clips" className="text-2xl sm:text-[2rem]">More clips</h2>
            <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {more.map((x) => <li key={x.id}><ClipCard clip={x} /></li>)}
            </ul>
            <LinkButton to="/clips" variant="secondary" className="mt-8">See all clips</LinkButton>
          </Container>
        </Section>
      )}
    </>
  );
}
