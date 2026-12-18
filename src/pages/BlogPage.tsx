import { useQuery, keepPreviousData } from '@tanstack/react-query';
import SEO from '../components/SEO';
import { blogApi } from '../api/blogApi';
import type { BlogQueryObject } from '../types';
import { useDraft, useUrlFilters } from '../hooks/useUrlFilters';
import { Container, Section } from '../components/ui/Layout';
import { Button } from '../components/ui/Button';
import { EmptyState, ErrorState, LoadingRegion } from '../components/ui/States';
import { Pagination } from '../components/ui/Pagination';
import { FilterChips, SearchBox } from '../components/ui/Filters';
import { PageHeader } from '../components/ui/Page';
import { BlogCard, PreviewCardSkeleton } from '../components/cards/PreviewCards';

const PAGE_SIZE = 9;

export default function BlogPage() {
  const { get, page, update } = useUrlFilters();
  const q = get('q');
  const category = get('category');
  const [draft, setDraft] = useDraft(q);

  const list = useQuery({
    queryKey: ['blog', 'list', page, category, q],
    queryFn: async () => {
      const query: BlogQueryObject = { pageNumber: page, pageSize: PAGE_SIZE };
      if (category) query.department = category;
      if (q) query.searchTerm = q;
      const res = await blogApi.getPublishedPosts(query);
      if (!res.data.isSuccess) throw new Error(res.data.message || 'Failed to load posts');
      return res.data.data ?? { items: [], totalCount: 0, pageNumber: 1, pageSize: PAGE_SIZE, totalPages: 0 };
    },
    placeholderData: keepPreviousData,
  });
  const departments = useQuery({
    queryKey: ['blog', 'departments'],
    queryFn: () => blogApi.getDepartments().then((r) => r.data.data ?? []),
    staleTime: 10 * 60 * 1000,
  });

  const posts = list.data?.items ?? [];
  const totalPages = Math.max(1, Math.ceil((list.data?.totalCount ?? 0) / PAGE_SIZE));
  const filtered = !!(q || category);

  return (
    <>
      <SEO page="/blog" />
      <PageHeader
        crumbs={[{ to: '/', label: 'Home' }]}
        crumbLabel="Blog"
        title="Stories and insights"
        lead="Conference reports, teachings and stories from our ministry family."
      >
        <SearchBox label="Search posts" value={draft} onChange={setDraft} onSubmit={(v) => update({ q: v || null })} placeholder="e.g. Royal Priesthood" />
      </PageHeader>
      <Section>
        <Container>
          <FilterChips
            label="Ministry"
            className="mb-8"
            value={category}
            onChange={(v) => update({ category: v || null })}
            options={[{ value: '', label: 'All' }, ...(departments.data ?? []).map((d) => ({ value: d.name, label: d.name }))]}
          />
          {list.isLoading ? (
            <LoadingRegion label="Loading posts" className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }, (_, i) => <PreviewCardSkeleton key={i} />)}
            </LoadingRegion>
          ) : list.isError ? (
            <ErrorState action={<Button variant="secondary" onClick={() => list.refetch()}>Try again</Button>} />
          ) : !posts.length ? (
            <EmptyState
              title={filtered ? 'No posts match that search.' : 'New posts are on their way.'}
              description={filtered ? 'Try another word, or clear the filters.' : 'Check back soon for conference reports and teachings.'}
              action={filtered ? <Button variant="secondary" onClick={() => update({ q: null, category: null })}>Clear filters</Button> : undefined}
            />
          ) : (
            <>
              <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {posts.map((p) => <li key={p.id}><BlogCard post={p} /></li>)}
              </ul>
              <Pagination page={page} totalPages={totalPages} onChange={(p) => { update({ page: String(p) }); window.scrollTo({ top: 0 }); }} className="mt-12" label="Blog pages" />
            </>
          )}
        </Container>
      </Section>
    </>
  );
}
