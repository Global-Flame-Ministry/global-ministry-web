import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import SEO from '../components/SEO';
import { blogApi } from '../api/blogApi';
import ShareButtons from '../components/blog/ShareButtons';
import ArticleView from '../components/blog/ArticleView';
import { NewsletterSignup } from '../components/newsletter/NewsletterSignup';
import { blogMeta } from '../seo/meta';
import { canonicalUrl } from '../seo/site';
import { Container, Section } from '../components/ui/Layout';
import { LinkButton } from '../components/ui/Button';
import { EmptyState, LoadingRegion, Skeleton } from '../components/ui/States';
import { Breadcrumbs } from '../components/ui/Page';
import { BlogCard } from '../components/cards/PreviewCards';
import ArticleSidebar from '../components/blog/ArticleSidebar';
import BackToTop from '../components/ui/BackToTop';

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
    staleTime: 5 * 60 * 1000,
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

  return (
    <>
      <SEO {...blogMeta(p)} />
      <ArticleView
        article={{ ...p, date: p.createdOn }}
        crumbs={<Breadcrumbs items={[{ to: '/', label: 'Home' }, { to: '/blog', label: 'Blog' }]} current={p.title} />}
        aside={<ArticleSidebar currentSlug={p.slug} />}
        footer={
          <div className="mt-12 border-t border-line pt-8">
            <ShareButtons url={canonicalUrl(`/blog/${p.slug}`)} title={p.title} />
          </div>
        }
      />

      <NewsletterSignup layout="band" source="post" heading="Enjoyed this? Get the next one by email" />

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
      <BackToTop />
    </>
  );
}
