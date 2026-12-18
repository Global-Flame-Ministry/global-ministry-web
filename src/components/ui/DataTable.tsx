import type { ReactNode } from 'react';
import { cn } from './cn';
import { EmptyState, ErrorState, LoadingRegion, Skeleton } from './States';

export type Column<T> = {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  /** Right-align numbers and actions. */
  align?: 'left' | 'right';
  /** Hide below 768px in the table; the phone card list still shows it unless `primary`/`hideOnCard`. */
  hideOnMobile?: boolean;
  className?: string;
};

type Props<T> = {
  columns: Column<T>[];
  rows: T[] | undefined;
  rowKey: (row: T) => string | number;
  caption: string;
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
  empty?: { title: ReactNode; description?: ReactNode; action?: ReactNode };
  /** Optional per-row actions (edit/delete), shown at the end of the row. */
  actions?: (row: T) => ReactNode;
};

/**
 * Admin table. A real <table> (caption, th scope) from 768px up; on phones each row becomes a card
 * with label/value pairs, so nothing scrolls sideways. Loading, error and empty states are built in.
 */
export function DataTable<T>({ columns, rows, rowKey, caption, loading, error, onRetry, empty, actions }: Props<T>) {
  if (error) {
    return (
      <ErrorState
        action={!!onRetry && (
          <button type="button" onClick={onRetry} className="font-semibold text-plum underline underline-offset-4">
            Try again
          </button>
        )}
      />
    );
  }
  if (loading || !rows) {
    return (
      <LoadingRegion label={`Loading ${caption.toLowerCase()}`} className="space-y-2">
        {Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-14 w-full" />)}
      </LoadingRegion>
    );
  }
  if (rows.length === 0) {
    return <EmptyState title={empty?.title ?? 'Nothing here yet.'} description={empty?.description} action={empty?.action} />;
  }

  return (
    <div className="rounded-lg border border-line bg-surface">
      <table className="hidden w-full text-left text-[0.9375rem] md:table">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-line">
            {columns.map((c) => (
              <th
                key={c.key}
                scope="col"
                className={cn('px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted', c.align === 'right' && 'text-right', c.className)}
              >
                {c.header}
              </th>
            ))}
            {!!actions && <th scope="col" className="px-4 py-3"><span className="sr-only">Actions</span></th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={rowKey(r)} className="border-b border-line last:border-0 hover:bg-canvas">
              {columns.map((c) => (
                <td key={c.key} className={cn('px-4 py-3 align-middle text-body', c.align === 'right' && 'text-right', c.className)}>
                  {c.cell(r)}
                </td>
              ))}
              {!!actions && <td className="px-4 py-3 text-right">{actions(r)}</td>}
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="divide-y divide-line md:hidden" aria-label={caption}>
        {rows.map((r) => (
          <li key={rowKey(r)} className="p-4">
            <dl className="grid grid-cols-[minmax(6rem,auto)_1fr] gap-x-4 gap-y-1.5 text-[0.9375rem]">
              {columns.map((c) => (
                <div key={c.key} className="contents">
                  <dt className="text-sm text-muted">{c.header}</dt>
                  <dd className="text-body">{c.cell(r)}</dd>
                </div>
              ))}
            </dl>
            {!!actions && <div className="mt-3 flex gap-2">{actions(r)}</div>}
          </li>
        ))}
      </ul>
    </div>
  );
}
