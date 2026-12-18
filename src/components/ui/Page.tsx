import type { HTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Container } from './Layout';
import { cn } from './cn';

/**
 * Building blocks for content pages: a light page header, a comfortable reading column, and
 * "keep reading" links at the end. Pages compose these instead of inventing their own hero.
 */

type Crumb = { to: string; label: string };

export function Breadcrumbs({ items, current }: { items: Crumb[]; current: string }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-5 text-sm text-muted">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {items.map((c) => (
          <li key={c.to} className="flex items-center gap-2">
            <Link to={c.to} className="hover:text-ink hover:underline hover:underline-offset-4">{c.label}</Link>
            <span aria-hidden="true">/</span>
          </li>
        ))}
        <li aria-current="page" className="truncate text-body">{current}</li>
      </ol>
    </nav>
  );
}

type HeaderProps = {
  title: ReactNode;
  lead?: ReactNode;
  eyebrow?: ReactNode;
  crumbs?: Crumb[];
  /** Short label for the current page in the breadcrumb; defaults to the title when it is a string. */
  crumbLabel?: string;
  /** Buttons, search or filters under the lead. */
  children?: ReactNode;
  /** Optional photo or media on the right on wide screens. */
  aside?: ReactNode;
  className?: string;
};

export function PageHeader({ title, lead, eyebrow, crumbs, crumbLabel, children, aside, className }: HeaderProps) {
  return (
    <header className={cn('border-b border-line bg-surface', className)}>
      <Container className={cn('py-10 sm:py-14 lg:py-16', !!aside && 'grid items-center gap-10 lg:grid-cols-12 lg:gap-16')}>
        <div className={aside ? 'lg:col-span-7' : 'max-w-3xl'}>
          {!!crumbs?.length && <Breadcrumbs items={crumbs} current={crumbLabel ?? (typeof title === 'string' ? title : '')} />}
          {!!eyebrow && <p className="mb-3 text-xs font-semibold uppercase tracking-[0.12em] text-plum">{eyebrow}</p>}
          <h1 className="text-[2.25rem] leading-[1.1] sm:text-4xl lg:text-[3.25rem]">{title}</h1>
          {!!lead && <p className="mt-4 max-w-2xl text-lg text-body sm:text-xl sm:leading-relaxed">{lead}</p>}
          {!!children && <div className="mt-7">{children}</div>}
        </div>
        {!!aside && <div className="lg:col-span-5">{aside}</div>}
      </Container>
    </header>
  );
}

/** Long-form text: 68 characters wide, headings, quotes and lists styled from the tokens. */
export function Prose({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'max-w-[68ch] text-body',
        '[&_p]:mt-5 [&_p:first-child]:mt-0',
        '[&_h2]:mt-12 [&_h2]:text-2xl [&_h2]:sm:text-[1.75rem] [&_h2]:leading-tight',
        '[&_h3]:mt-8 [&_h3]:text-xl',
        '[&_strong]:font-semibold [&_strong]:text-ink',
        '[&_a]:font-medium [&_a]:text-plum [&_a]:underline [&_a]:underline-offset-4',
        '[&_ul]:mt-5 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6 [&_ol]:mt-5 [&_ol]:list-decimal [&_ol]:space-y-2 [&_ol]:pl-6',
        className,
      )}
      {...rest}
    />
  );
}

/** A pull quote: plum rule on the left, the words in ink, the speaker underneath. */
export function PullQuote({ children, cite, className }: { children: ReactNode; cite?: ReactNode; className?: string }) {
  return (
    <figure className={cn('my-10 border-l-2 border-plum pl-5', className)}>
      <blockquote className="text-xl font-medium leading-snug tracking-[-0.01em] text-ink sm:text-2xl">{children}</blockquote>
      {!!cite && <figcaption className="mt-3 text-sm text-muted">{cite}</figcaption>}
    </figure>
  );
}

/** "Keep reading" links at the end of a page in a series (About → Story → Mission …). */
export function PageNav({ prev, next, className }: { prev?: Crumb; next?: Crumb; className?: string }) {
  if (!prev && !next) return null;
  const cls = 'group flex flex-col rounded-lg border border-line bg-surface p-5 transition-colors hover:border-line-strong';
  return (
    <nav aria-label="Keep reading" className={cn('mt-14 grid gap-3 border-t border-line pt-10 sm:grid-cols-2', className)}>
      {prev ? (
        <Link to={prev.to} className={cls}>
          <span className="text-sm text-muted">Previous</span>
          <span className="mt-1 font-semibold text-ink group-hover:text-plum"><span aria-hidden="true">← </span>{prev.label}</span>
        </Link>
      ) : <span className="hidden sm:block" />}
      {!!next && (
        <Link to={next.to} className={cn(cls, 'sm:items-end sm:text-right')}>
          <span className="text-sm text-muted">Next</span>
          <span className="mt-1 font-semibold text-ink group-hover:text-plum">{next.label}<span aria-hidden="true"> →</span></span>
        </Link>
      )}
    </nav>
  );
}
