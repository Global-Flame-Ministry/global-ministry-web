import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import SEO from '../components/SEO';
import { blogApi } from '../api/blogApi';
import ShareButtons from '../components/blog/ShareButtons';
import ContentBlock from '../components/blog/ContentBlock';
import SmartImage from '../components/SmartImage';
import ClipPlayer from '../components/ClipPlayer';
import EventTimingBadge from '../components/EventTimingBadge';
import { getReadTime } from '../utils/readTime';
import { formatDate } from '../utils/dates';
import { blogMeta } from '../seo/meta';
import { canonicalUrl } from '../seo/site';
import { cldUrl } from '../utils/cloudinary';
import { Container, Section } from '../components/ui/Layout';
import { LinkButton } from '../components/ui/Button';
import { EmptyState, LoadingRegion, Skeleton } from '../components/ui/States';
import { Breadcrumbs } from '../components/ui/Page';
import { BlogCard } from '../components/cards/PreviewCards';

export default function BlogPostDetail() {
  const { slug } = useParams<{ slug: string }>();

  const post = useQuery({
    queryKey: ['blog', 'post', slug],
    queryFn: async () => {
      const res = await blogApi.getBlogPostBySlug(slug!);
      return res.data.isSuccess ? res.data.data ?? null : null;
    },
    enabled: !!slug,
  });
  const related = useQuery({
    queryKey: ['blog', 'related', slug],
    queryFn: () => blogApi.getRelated(slug!, 3).then((r) => r.data.data ?? []),
    enabled: !!slug,
  });

  if (post.isLoading) {
    return (
      <Section>
        <Container>
          <LoadingRegion label="Loading post" className="mx-auto max-w-[68ch] space-y-4">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-3/4" />
            <Skeleton className="mt-8 aspect-video w-full" />
          </LoadingRegion>
        </Container>
      </Section>
    );
  }

  if (!post.data) {
    return (
      <Section>
        <SEO title="Post not found" description="This blog post does not exist or has been removed." noindex />
        <Container>
          <EmptyState
            title="We couldn’t find that post."
            description="It may have been moved or removed."
            action={<LinkButton to="/blog" variant="secondary">See all posts</LinkButton>}
          />
        </Container>
      </Section>
    );
  }

  const p = post.data;
  const date = formatDate(p.createdOn, 'en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  const blocks = p.blocks.slice().sort((a, b) => a.displayOrder - b.displayOrder);

  return (
    <>
      <SEO {...blogMeta(p)} />
      <article>
        <header className="border-b border-line bg-surface">
          <Container className="py-10 sm:py-14">
            <div className="mx-auto max-w-[68ch]">
              <Breadcrumbs items={[{ to: '/', label: 'Home' }, { to: '/blog', label: 'Blog' }]} current={p.title} />
              {!!p.department && <p className="text-xs font-semibold uppercase tracking-[0.1em] text-plum">{p.department}</p>}
              <h1 className="mt-2 text-[2rem] leading-[1.12] break-words sm:text-4xl lg:text-[2.75rem]">{p.title}</h1>
              {!!p.excerpt && <p className="mt-4 text-lg text-body sm:text-xl sm:leading-relaxed">{p.excerpt}</p>}
              <p className="mt-5 text-[0.9375rem] text-muted">
                {p.authorName}
                <span aria-hidden="true"> · </span>
                <time dateTime={p.createdOn}>{date}</time>
                <span aria-hidden="true"> · </span>
                {getReadTime(p.blocks)} min read
              </p>
              {!!(p.eventStartsAt || p.eventEndsAt) && <EventTimingBadge startsAt={p.eventStartsAt} endsAt={p.eventEndsAt} className="mt-4" />}
            </div>
          </Container>
        </header>

        <Section>
          <Container>
            <div className="mx-auto max-w-[68ch]">
              {!!p.coverImageUrl && <SmartImage src={cldUrl(p.coverImageUrl, { width: 1600 })} alt="" variant="article" priority className="mt-0 mb-10" />}
              {!!p.videoUrl && <div className="mb-10"><ClipPlayer src={p.videoUrl} title={p.title} /></div>}
              <div>{blocks.map((b) => <ContentBlock key={b.id} block={b} />)}</div>
              <div className="mt-12 border-t border-line pt-8">
                <ShareButtons url={canonicalUrl(`/blog/${p.slug}`)} title={p.title} />
              </div>
            </div>
          </Container>
        </Section>
      </article>

      {(related.data?.length ?? 0) > 0 && (
        <Section tone="surface" className="border-t border-line" aria-labelledby="related-title">
          <Container>
            <h2 id="related-title" className="text-2xl sm:text-[2rem]">More from the blog</h2>
            <ul className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {related.data!.map((r) => <li key={r.id}><BlogCard post={r} /></li>)}
            </ul>
            <LinkButton to="/blog" variant="secondary" className="mt-8">See all posts</LinkButton>
          </Container>
        </Section>
      )}
    </>
  );
}
