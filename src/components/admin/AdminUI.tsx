import type { ReactNode } from 'react';
import { cn } from '../ui/cn';

/** Content width and rhythm for every admin page (the frame adds the outer padding). */
export function AdminPage({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('mx-auto w-full max-w-6xl', className)}>{children}</div>;
}

/** Page title, one-line description and the page's main actions (e.g. "New sermon"). */
export function AdminHeader({ title, description, actions }: { title: ReactNode; description?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-col gap-4 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl sm:text-[1.75rem]">{title}</h1>
        {!!description && <p className="mt-1.5 text-[0.9375rem] text-muted">{description}</p>}
      </div>
      {!!actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
    </header>
  );
}

/** Small status label for table rows: Published, Draft, Pending… */
export function StatusTag({ tone = 'neutral', children }: { tone?: 'success' | 'warning' | 'danger' | 'accent' | 'neutral'; children: ReactNode }) {
  const cls = {
    success: 'bg-success-tint text-success',
    warning: 'bg-warning-tint text-warning',
    danger: 'bg-danger-tint text-danger',
    accent: 'bg-plum-tint text-plum',
    neutral: 'bg-subtle text-muted',
  }[tone];
  return <span className={cn('inline-block shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold', cls)}>{children}</span>;
}
