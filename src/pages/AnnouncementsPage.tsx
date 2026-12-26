import { useMemo, useState } from 'react';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import SEO from '../components/SEO';
import Linkify from '../components/Linkify';
import { announcementApi } from '../api/announcementApi';
import type { AnnouncementDto } from '../types';
import { formatDate } from '../utils/dates';
import { useDraft, useUrlFilters } from '../hooks/useUrlFilters';
import { Container, Section } from '../components/ui/Layout';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { EmptyState, ErrorState, LoadingRegion, Skeleton } from '../components/ui/States';
import { Pagination } from '../components/ui/Pagination';
import { FilterChips, SearchBox } from '../components/ui/Filters';
import { PageHeader } from '../components/ui/Page';
import { NewsletterSignup } from '../components/newsletter/NewsletterSignup';

const PAGE_SIZE = 10;
const longDate = (d: string) => formatDate(d, 'en-US', { year: 'numeric', month: 'long', day: 'numeric' });

export default function AnnouncementsPage() {
  const { get, page, update } = useUrlFilters();
  const q = get('q');
  const category = get('category');
  const [draft, setDraft] = useDraft(q);
  const [open, setOpen] = useState<AnnouncementDto | null>(null);

  const list = useQuery({
    queryKey: ['announcements', 'list', page, q, category],
    queryFn: () =>
      announcementApi
        .getAll({ pageNumber: page, pageSize: PAGE_SIZE, title: q || undefined, category: category || undefined, module: 'Ministry' })
        .then((r) => ({ items: r.data.data?.items ?? [], total: r.data.data?.totalCount ?? 0 })),
    placeholderData: keepPreviousData,
  });
  const items = useMemo(() => list.data?.items ?? [], [list.data]);
  const categories = useMemo(() => [...new Set(items.map((a) => a.category).filter(Boolean))], [items]);
  const totalPages = Math.ceil((list.data?.total ?? 0) / PAGE_SIZE);
  const filtered = !!(q || category);

  return (
    <>
      <SEO page="/announcements" />
      <PageHeader
        crumbs={[{ to: '/', label: 'Home' }]}
        crumbLabel="Announcements"
        title="Announcements"
        lead="News and notices from Global Flame Ministry."
      >
        <SearchBox label="Search announcements" value={draft} onChange={setDraft} onSubmit={(v) => update({ q: v || null })} />
      </PageHeader>
      <Section>
        <Container className="lg:grid lg:grid-cols-[minmax(0,48rem)_18rem] lg:justify-center lg:gap-10 xl:gap-14">
          <div className="min-w-0">
          <FilterChips
            label="Category"
            className="mb-8"
            value={category}
            onChange={(v) => update({ category: v || null })}
            options={[{ value: '', label: 'All' }, ...categories.map((c) => ({ value: c, label: c }))]}
          />
          {list.isLoading ? (
            <LoadingRegion label="Loading announcements" className="space-y-4">
              {[0, 1, 2].map((i) => <Skeleton key={i} className="h-36 w-full" />)}
            </LoadingRegion>
          ) : list.isError ? (
            <ErrorState action={<Button variant="secondary" onClick={() => list.refetch()}>Try again</Button>} />
          ) : !items.length ? (
            <EmptyState
              title={filtered ? 'No announcements match that search.' : 'No announcements right now.'}
              description={filtered ? 'Try another word, or clear the filters.' : 'News and notices will appear here.'}
              action={filtered ? <Button variant="secondary" onClick={() => update({ q: null, category: null })}>Clear filters</Button> : undefined}
            />
          ) : (
            <>
              <ul className="space-y-4">
                {items.map((a) => (
                  <li key={a.id}>
                    <article className="rounded-lg border border-line bg-surface p-5 sm:p-6">
                      <p className="text-xs font-semibold uppercase tracking-[0.1em] text-plum">
                        {a.category || 'General'}
                        <span className="text-muted"> · <time dateTime={a.createdOn}>{longDate(a.createdOn)}</time></span>
                      </p>
                      <h2 className="mt-2 text-xl font-semibold leading-snug">{a.title}</h2>
                      <p className="mt-2 line-clamp-3 whitespace-pre-wrap text-body"><Linkify text={a.content} /></p>
                      {a.content.length > 240 && (
                        <Button variant="ghost" size="sm" className="-ml-3 mt-2" onClick={() => setOpen(a)}>
                          Read the full announcement<span className="sr-only">: {a.title}</span>
                        </Button>
                      )}
                    </article>
                  </li>
                ))}
              </ul>
              <Pagination page={page} totalPages={totalPages} onChange={(p) => { update({ page: String(p) }); window.scrollTo({ top: 0 }); }} className="mt-10" label="Announcement pages" />
            </>
          )}
          </div>
          <aside className="mt-12 lg:mt-0">
            <div className="lg:sticky lg:top-24">
              <NewsletterSignup
                layout="card"
                source="page"
                heading="News in your inbox"
                text="Get new blog posts and church news by email. We’ll ask you to confirm first."
              />
            </div>
          </aside>
        </Container>
      </Section>
      <Modal open={!!open} onClose={() => setOpen(null)} title={open?.title ?? ''} description={open ? `${open.category || 'General'} · ${longDate(open.createdOn)}` : undefined} size="lg">
        {!!open && <p className="whitespace-pre-wrap text-body"><Linkify text={open.content} /></p>}
      </Modal>
    </>
  );
}
