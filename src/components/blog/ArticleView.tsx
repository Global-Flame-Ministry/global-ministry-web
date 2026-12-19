import type { ReactNode } from 'react';
import type { BlogBlockDto } from '../../types';
import SmartImage from '../SmartImage';
import ClipPlayer from '../ClipPlayer';
import EventTimingBadge from '../EventTimingBadge';
import ContentBlock from './ContentBlock';
import { Container } from '../ui/Layout';
import { getReadTime } from '../../utils/readTime';
import { formatDate } from '../../utils/dates';
import { cldUrl } from '../../utils/cloudinary';

export type ArticleData = {
  title: string;
  excerpt?: string | null;
  department?: string | null;
  authorName?: string | null;
  /** ISO date shown under the title. */
  date: string;
  coverImageUrl?: string | null;
  videoUrl?: string | null;
  eventStartsAt?: string | null;
  eventEndsAt?: string | null;
  blocks: BlogBlockDto[];
};

/**
 * A blog article as visitors see it: header (department, title, summary, byline) and body (cover,
 * video, blocks). Used by the public post page and by the admin editor's Preview, so the preview
 * is exactly what will be published.
 */
export default function ArticleView({ article: a, crumbs, footer, aside }: { article: ArticleData; crumbs?: ReactNode; footer?: ReactNode; aside?: ReactNode }) {
  const blocks = a.blocks.slice().sort((x, y) => x.displayOrder - y.displayOrder);
  const date = formatDate(a.date, 'en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  return (
    <article>
      <header className="border-b border-line bg-surface">
        <Container className="py-10 sm:py-14">
          <div className="mx-auto max-w-[68ch]">
            {crumbs}
            {!!a.department && <p className="text-xs font-semibold uppercase tracking-[0.1em] text-plum">{a.department}</p>}
            <h1 className="mt-2 text-[2rem] leading-[1.12] break-words sm:text-4xl lg:text-[2.75rem]">{a.title}</h1>
            {!!a.excerpt && <p className="mt-4 text-lg text-body sm:text-xl sm:leading-relaxed">{a.excerpt}</p>}
            <p className="mt-5 text-[0.9375rem] text-muted">
              {!!a.authorName && <>{a.authorName}<span aria-hidden="true"> · </span></>}
              <time dateTime={a.date}>{date}</time>
              <span aria-hidden="true"> · </span>
              {getReadTime(blocks)} min read
            </p>
            {!!(a.eventStartsAt || a.eventEndsAt) && <EventTimingBadge startsAt={a.eventStartsAt} endsAt={a.eventEndsAt} className="mt-4" />}
          </div>
        </Container>
      </header>

      <div className="py-[var(--section-y)]">
        <Container className={aside ? 'lg:grid lg:grid-cols-[minmax(0,1fr)_17rem] lg:gap-10 xl:grid-cols-[minmax(0,1fr)_19rem] xl:gap-14' : undefined}>
          <div className="mx-auto min-w-0 max-w-[68ch]">
            {!!a.coverImageUrl && <SmartImage src={cldUrl(a.coverImageUrl, { width: 1600 })} alt="" variant="article" priority className="mt-0 mb-10" />}
            {!!a.videoUrl && <div className="mb-10"><ClipPlayer src={a.videoUrl} title={a.title} /></div>}
            <div>{blocks.map((b) => <ContentBlock key={b.id} block={b} />)}</div>
            {footer}
          </div>
          {!!aside && <aside className="hidden lg:block"><div className="sticky top-24">{aside}</div></aside>}
        </Container>
      </div>
    </article>
  );
}
