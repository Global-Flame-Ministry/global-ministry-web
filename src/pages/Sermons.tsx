import { useMemo, useState, type FormEvent } from 'react';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import SEO from '../components/SEO';
import { sermonFacetsQuery, sermonListQuery, type SermonCategory } from '../queries/public';
import { CATEGORY_LABEL } from '../content/church';
import { seriesPath } from '../utils/series';
import { Container, Section } from '../components/ui/Layout';
import { Button, LinkButton } from '../components/ui/Button';
import { Tag } from '../components/ui/Card';
import { SelectField, TextField } from '../components/ui/Field';
import { EmptyState, ErrorState, LoadingRegion } from '../components/ui/States';
import { Pagination } from '../components/ui/Pagination';
import { cn } from '../components/ui/cn';
import { SermonCard, SermonCardSkeleton, SermonThumb } from '../components/cards/SermonCard';
import { sermonDate, sermonPath } from '../utils/sermonFormat';
import type { SermonDto } from '../types';

const PAGE_SIZE = 12;
const CATEGORIES: Array<{ value: '' | SermonCategory; label: string }> = [
  { value: '', label: 'All' },
  { value: 'Conference', label: CATEGORY_LABEL.Conference },
  { value: 'PowerService', label: CATEGORY_LABEL.PowerService },
  { value: 'MorningGlory', label: CATEGORY_LABEL.MorningGlory },
];

/** The newest featured message's series, with its first session and date range. */
function useFeaturedSeries(all: SermonDto[] | undefined) {
  return useMemo(() => {
    if (!all?.length) return null;
    const lead = all.find((s) => s.isFeatured) ?? null;
    if (!lead?.series) return null;
    const inSeries = all
      .filter((s) => s.series === lead.series)
      .sort((a, b) => a.sermonDate.localeCompare(b.sermonDate));
    return { lead, first: inSeries[0], count: inSeries.length, from: inSeries[0], to: inSeries[inSeries.length - 1] };
  }, [all]);
}

function FeaturedSeries({ all }: { all: SermonDto[] | undefined }) {
  const f = useFeaturedSeries(all);
  if (!f) return null;
  const range = f.from.sermonDate === f.to.sermonDate ? sermonDate(f.from) : `${sermonDate(f.from)} – ${sermonDate(f.to)}`;
  return (
    <section aria-labelledby="featured-series" className="mb-12 grid overflow-hidden rounded-lg border border-line bg-surface md:grid-cols-2">
      <SermonThumb sermon={f.lead} width={720} priority className="md:aspect-auto md:h-full md:min-h-72" />
      <div className="flex flex-col justify-center p-6 sm:p-8 lg:p-10">
        <Tag tone="plum" className="self-start">Featured series</Tag>
        <h2 id="featured-series" className="mt-4 text-2xl sm:text-[2rem] sm:leading-tight">{f.lead.series}</h2>
        <p className="mt-3 text-[0.9375rem] text-muted">
          {f.count} {f.count === 1 ? 'message' : 'messages'}
          <span aria-hidden="true"> · </span>
          {range}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <LinkButton to={sermonPath(f.first)}>Play from session 1</LinkButton>
          <LinkButton to={seriesPath(f.lead.series)} variant="secondary">View series</LinkButton>
        </div>
      </div>
    </section>
  );
}

const Sermons: React.FC = () => {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const category = (params.get('category') ?? '') as '' | SermonCategory;
  const speaker = params.get('speaker') ?? '';
  const oldest = params.get('sort') === 'oldest';
  const page = Math.max(1, Number(params.get('page')) || 1);
  const [draft, setDraft] = useState(q);
  const [lastQ, setLastQ] = useState(q);
  if (lastQ !== q) { setLastQ(q); setDraft(q); } // keep the box in step with back/forward

  const update = (next: Record<string, string | null>) => {
    const p = new URLSearchParams(params);
    for (const [k, v] of Object.entries(next)) {
      if (v) p.set(k, v);
      else p.delete(k);
    }
    if (!('page' in next)) p.delete('page');
    setParams(p);
  };

  const facets = useQuery(sermonFacetsQuery());
  const list = useQuery({
    ...sermonListQuery({ page, pageSize: PAGE_SIZE, title: q, speaker, category: category || undefined, newestFirst: !oldest }),
    placeholderData: keepPreviousData,
  });

  const speakers = useMemo(
    () => [...new Set((facets.data ?? []).map((s) => s.speaker.trim()).filter(Boolean))].sort(),
    [facets.data],
  );
  const filtered = !!(q || category || speaker);
  const total = list.data?.totalCount ?? 0;
  const totalPages = list.data?.totalPages ?? Math.ceil(total / PAGE_SIZE);

  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    update({ q: draft.trim() || null });
  };

  return (
    <>
      <SEO page="/sermons" />
      <Section space="sm" className="border-b border-line bg-surface">
        <Container>
          <h1 className="text-3xl sm:text-4xl">Sermons and teachings</h1>
          <p className="mt-3 max-w-2xl text-lg text-body">
            Watch, listen and grow. Messages from Power Service, Morning Glory and our conferences.
          </p>
          <form role="search" onSubmit={onSearch} className="mt-8 flex max-w-2xl flex-col gap-3 xs:flex-row xs:items-end">
            <TextField
              label="Search messages by title"
              type="search"
              name="q"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="e.g. Royal Priesthood"
              wrapperClassName="flex-1"
              autoComplete="off"
            />
            <Button type="submit" size="md" className="xs:self-end">Search</Button>
          </form>
        </Container>
      </Section>

      <Section space="sm">
        <Container>
          {!filtered && page === 1 && <FeaturedSeries all={facets.data} />}

          <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div role="group" aria-label="Service" className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
              {CATEGORIES.map((c) => {
                const on = category === c.value;
                return (
                  <button
                    key={c.label}
                    type="button"
                    aria-pressed={on}
                    onClick={() => update({ category: c.value || null })}
                    className={cn(
                      'min-h-10 shrink-0 rounded-md border px-4 text-[0.9375rem] font-medium transition-colors',
                      on ? 'border-plum bg-plum text-white' : 'border-line bg-surface text-ink hover:border-line-strong',
                    )}
                  >
                    {c.label}
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-2 gap-3 sm:flex">
              <SelectField label="Speaker" value={speaker} onChange={(e) => update({ speaker: e.target.value || null })} wrapperClassName="sm:w-56">
                <option value="">All speakers</option>
                {speakers.map((s) => <option key={s} value={s}>{s}</option>)}
              </SelectField>
              <SelectField label="Sort" value={oldest ? 'oldest' : 'newest'} onChange={(e) => update({ sort: e.target.value === 'oldest' ? 'oldest' : null })} wrapperClassName="sm:w-44">
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
              </SelectField>
            </div>
          </div>

          <h2 className="mb-5 text-lg font-semibold" aria-live="polite">
            {filtered ? 'Results' : 'All messages'}
            {!!list.data && <span className="font-normal text-muted"> · {total}</span>}
          </h2>

          {list.isLoading ? (
            <LoadingRegion label="Loading messages" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }, (_, i) => <SermonCardSkeleton key={i} />)}
            </LoadingRegion>
          ) : list.isError ? (
            <ErrorState action={<Button variant="secondary" onClick={() => list.refetch()}>Try again</Button>} />
          ) : !list.data?.items.length ? (
            filtered ? (
              <EmptyState
                title={q ? `No messages match “${q}”.` : 'No messages match these filters.'}
                description="Try another word, or clear the filters."
                action={<Button variant="secondary" onClick={() => setParams(new URLSearchParams())}>Clear filters</Button>}
              />
            ) : (
              <EmptyState
                title="New messages are on their way."
                description="Past services are on our YouTube channel."
                action={<LinkButton href="https://www.youtube.com/@globalflame273" variant="secondary">Open YouTube</LinkButton>}
              />
            )
          ) : (
            <>
              <ul className={cn('grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6 xl:grid-cols-4', list.isPlaceholderData && 'opacity-60')}>
                {list.data.items.map((s) => (
                  <li key={s.id}><SermonCard sermon={s} /></li>
                ))}
              </ul>
              <Pagination
                className="mt-10"
                label="Messages pages"
                page={page}
                totalPages={totalPages}
                onChange={(p) => { update({ page: p > 1 ? String(p) : null }); window.scrollTo({ top: 0 }); }}
              />
            </>
          )}
        </Container>
      </Section>
    </>
  );
};

export default Sermons;
