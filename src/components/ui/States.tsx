import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from './cn';

/** Placeholder block shown while content loads. Never show "No items" before data has arrived. */
export function Skeleton({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div aria-hidden="true" className={cn('animate-pulse rounded-md bg-subtle', className)} {...rest} />;
}

/** Wraps skeletons so screen readers hear one "Loading" instead of nothing. */
export function LoadingRegion({ label = 'Loading', children, className }: { label?: string; children: ReactNode; className?: string }) {
  return (
    <div role="status" aria-busy="true" aria-live="polite" className={className}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

type StateProps = {
  title: ReactNode;
  description?: ReactNode;
  /** The next step: a button or link. Empty states always offer one. */
  action?: ReactNode;
  className?: string;
  /** compact = one row (inside a list); block = centred (whole-page area). */
  layout?: 'compact' | 'block';
};

/** Shown only after data has loaded and is truly empty. */
export function EmptyState({ title, description, action, className, layout = 'compact' }: StateProps) {
  return (
    <div
      className={cn(
        'rounded-lg border border-dashed border-line-strong bg-surface',
        layout === 'compact'
          ? 'flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6'
          : 'flex flex-col items-center gap-4 px-6 py-12 text-center',
        className,
      )}
    >
      <div className={layout === 'block' ? 'max-w-md' : undefined}>
        <p className="font-semibold text-ink">{title}</p>
        {!!description && <p className="mt-1 text-body">{description}</p>}
      </div>
      {!!action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/** A request failed. Says what happened in plain words and offers a retry. */
export function ErrorState({ title = 'We couldn’t load this right now.', description = 'Check your connection and try again.', action, className, layout = 'compact' }: Partial<StateProps>) {
  return (
    <div
      role="alert"
      className={cn(
        'rounded-lg border border-danger/25 bg-danger-tint',
        layout === 'compact'
          ? 'flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6'
          : 'flex flex-col items-center gap-4 px-6 py-12 text-center',
        className,
      )}
    >
      <div>
        <p className="font-semibold text-danger">{title}</p>
        {!!description && <p className="mt-1 text-body">{description}</p>}
      </div>
      {!!action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/** Inline confirmation after a form is sent. */
export function SuccessState({ title, description, action, className }: StateProps) {
  return (
    <div role="status" className={cn('rounded-lg border border-success/25 bg-success-tint p-5 sm:p-6', className)}>
      <p className="flex items-center gap-2 font-semibold text-success">
        <svg viewBox="0 0 20 20" className="size-5" fill="none" aria-hidden="true">
          <path d="m5 10.5 3 3 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {title}
      </p>
      {!!description && <p className="mt-1 text-body">{description}</p>}
      {!!action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/** A small inline spinner with a text label, for short waits that have no layout to skeleton. */
export function Spinner({ label }: { label: string }) {
  return (
    <p className="flex items-center gap-3 text-body">
      <span aria-hidden="true" className="size-5 animate-spin rounded-full border-2 border-line border-t-plum motion-reduce:animate-none" />
      {label}…
    </p>
  );
}
