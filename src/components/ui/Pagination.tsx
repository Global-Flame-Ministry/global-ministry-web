import { cn } from './cn';
import { pageWindow } from './pageWindow';

type Props = {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  className?: string;
  /** What is being paged, for the landmark label ("Messages pages"). */
  label?: string;
};


const item =
  'inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border px-3 text-[0.9375rem] font-medium tnum transition-colors';

export function Pagination({ page, totalPages, onChange, className, label = 'Pagination' }: Props) {
  if (totalPages <= 1) return null;
  const prev = page > 1;
  const next = page < totalPages;
  return (
    <nav aria-label={label} className={cn('flex items-center justify-center gap-2', className)}>
      <button
        type="button"
        onClick={() => onChange(page - 1)}
        disabled={!prev}
        className={cn(item, 'border-line bg-surface text-ink hover:border-line-strong disabled:text-muted/60 disabled:hover:border-line')}
      >
        <span aria-hidden="true">←</span>
        <span className="sr-only sm:not-sr-only sm:ml-1.5">Previous</span>
      </button>
      {/* Phones get "Page 2 of 5"; wider screens get the numbers. */}
      <span className="px-2 text-sm text-muted sm:hidden" aria-current="page">
        Page {page} of {totalPages}
      </span>
      <ul className="hidden items-center gap-2 sm:flex">
        {pageWindow(page, totalPages).map((p, i) =>
          p === 'gap' ? (
            <li key={`g${i}`} className="px-1 text-muted" aria-hidden="true">…</li>
          ) : (
            <li key={p}>
              <button
                type="button"
                onClick={() => onChange(p)}
                aria-current={p === page ? 'page' : undefined}
                aria-label={`Page ${p}`}
                className={cn(
                  item,
                  p === page ? 'border-plum bg-plum text-on-accent' : 'border-line bg-surface text-ink hover:border-line-strong',
                )}
              >
                {p}
              </button>
            </li>
          ),
        )}
      </ul>
      <button
        type="button"
        onClick={() => onChange(page + 1)}
        disabled={!next}
        className={cn(item, 'border-line bg-surface text-ink hover:border-line-strong disabled:text-muted/60 disabled:hover:border-line')}
      >
        <span className="sr-only sm:not-sr-only sm:mr-1.5">Next</span>
        <span aria-hidden="true">→</span>
      </button>
    </nav>
  );
}
