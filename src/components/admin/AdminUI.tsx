import { useEffect, useRef, type ComponentType, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, Plus, RefreshCw, Search, X } from 'lucide-react';
import { cn } from '../ui/cn';
import { useAuth } from '../../context/useAuthContext';

/*
 * Shared building blocks for every admin page, so all of them read the same way on a phone and on
 * a computer: one clear title, a search and filter bar, and list rows whose text never gets cut
 * off. Sizes: body text 15px, small text never under 13px, controls at least 44px tall, form
 * fields 16px (smaller makes iPhones zoom in).
 */

type Icon = ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }>;

/** Content width and rhythm for every admin page (the frame adds the outer padding). */
export function AdminPage({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('mx-auto w-full max-w-6xl', className)}>{children}</div>;
}

type HeaderProps = {
  title: ReactNode;
  /** One line under the title: what the page is for, or how many items there are. */
  description?: ReactNode;
  /** "12 events", shown under the title. */
  count?: ReactNode;
  onRefresh?: () => void;
  refreshing?: boolean;
  /** The page's main action, e.g. "New event". Full width on phones. */
  primary?: { label: string; onClick: () => void; icon?: Icon };
  /** Any other actions (secondary buttons), shown before the main one. */
  actions?: ReactNode;
};

/** Page title with its count or description, a refresh button and the main action. */
export function AdminHeader({ title, description, count, onRefresh, refreshing, primary, actions }: HeaderProps) {
  const PrimaryIcon = primary?.icon ?? Plus;
  return (
    <header className="mb-6 border-b border-line pb-5 sm:mb-8 sm:pb-6">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[1.75rem] leading-tight sm:text-3xl">{title}</h1>
          {!!(count || description) && (
            <p className="mt-1.5 text-[0.9375rem] text-muted">
              {count}
              {!!count && !!description && <span aria-hidden="true"> · </span>}
              {description}
            </p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {!!onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              aria-label="Refresh"
              title="Refresh"
              className="inline-flex size-11 items-center justify-center rounded-lg border border-line bg-surface text-muted transition-colors hover:text-ink"
            >
              <RefreshCw className={cn('size-[1.125rem]', refreshing && 'animate-spin')} aria-hidden="true" />
            </button>
          )}
          {!!actions && <div className="hidden items-center gap-2 sm:flex">{actions}</div>}
          {!!primary && (
            <span className="hidden sm:contents">
              <AdminButton onClick={primary.onClick}>
                <PrimaryIcon className="size-[1.125rem]" aria-hidden="true" /> {primary.label}
              </AdminButton>
            </span>
          )}
        </div>
      </div>
      {!!(primary || actions) && (
        <div className="mt-4 flex flex-col gap-2 sm:hidden">
          {!!actions && <div className="flex flex-wrap gap-2 [&>*]:flex-1">{actions}</div>}
          {!!primary && (
            <AdminButton onClick={primary.onClick} className="w-full">
              <PrimaryIcon className="size-[1.125rem]" aria-hidden="true" /> {primary.label}
            </AdminButton>
          )}
        </div>
      )}
    </header>
  );
}

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  loading?: boolean;
};

/** Admin button: 44px tall, readable label. */
export function AdminButton({ variant = 'primary', loading, className, children, disabled, type = 'button', ...rest }: ButtonProps) {
  const tone = {
    primary: 'bg-plum text-on-accent hover:bg-plum-hover',
    secondary: 'border border-line-strong bg-surface text-ink hover:border-plum hover:text-plum',
    danger: 'bg-danger text-on-accent hover:bg-danger-hover',
    ghost: 'text-body hover:bg-subtle hover:text-ink',
  }[variant];
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 text-[0.9375rem] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        tone,
        className,
      )}
      {...rest}
    >
      {!!loading && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

/** Search box plus filters. Phones: search on its own line, filters two to a row. */
export function AdminToolbar({
  search,
  children,
}: {
  search?: { value: string; onChange: (v: string) => void; placeholder: string; label?: string };
  children?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center">
      {!!search && (
        <label className="relative block lg:min-w-0 lg:flex-1">
          <span className="sr-only">{search.label ?? search.placeholder}</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-[1.125rem] -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            type="search"
            value={search.value}
            onChange={(e) => search.onChange(e.target.value)}
            placeholder={search.placeholder}
            className="min-h-11 w-full rounded-lg border border-control bg-surface py-2.5 pl-10 pr-3 text-base text-ink outline-none placeholder:text-muted focus:border-plum focus:ring-2 focus:ring-plum/20"
          />
        </label>
      )}
      {!!children && <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:gap-3 lg:flex-nowrap">{children}</div>}
    </div>
  );
}

/** A labelled dropdown filter. The label is read by screen readers; the first option says "All …". */
export function FilterSelect({
  label,
  value,
  onChange,
  options,
  className,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  className?: string;
}) {
  return (
    <label className={cn('relative block min-w-0', className)}>
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="min-h-11 w-full cursor-pointer appearance-none truncate rounded-lg border border-control bg-surface py-2.5 pl-3.5 pr-9 text-base text-ink outline-none focus:border-plum focus:ring-2 focus:ring-plum/20 sm:min-w-[10rem]"
      >
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted">
        <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.17l3.71-3.94a.75.75 0 1 1 1.08 1.04l-4.25 4.5a.75.75 0 0 1-1.08 0l-4.25-4.5a.75.75 0 0 1 .02-1.06Z" clipRule="evenodd" />
      </svg>
    </label>
  );
}

/** One-tap status filters ("All", "Pending", "Approved"). Scrolls sideways on narrow phones. */
export function FilterChips<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; count?: number }[];
}) {
  return (
    <div role="group" aria-label={label} className="col-span-2 -mx-1 flex gap-2 overflow-x-auto px-1 pb-1 sm:mx-0 sm:px-0">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.value)}
            className={cn(
              'inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-[0.9375rem] font-semibold transition-colors',
              on ? 'border-plum bg-plum text-on-accent' : 'border-line bg-surface text-body hover:border-plum hover:text-plum',
            )}
          >
            {o.label}
            {o.count != null && <span className={cn('tnum text-sm', on ? 'text-on-accent/80' : 'text-muted')}>{o.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

/** Small status label for list rows: Published, Draft, Pending… */
export function StatusTag({ tone = 'neutral', children }: { tone?: 'success' | 'warning' | 'danger' | 'accent' | 'neutral'; children: ReactNode }) {
  const cls = {
    success: 'bg-success-tint text-success',
    warning: 'bg-warning-tint text-warning',
    danger: 'bg-danger-tint text-danger',
    accent: 'bg-plum-tint text-plum',
    neutral: 'bg-subtle text-body',
  }[tone];
  return <span className={cn('inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[0.8125rem] font-semibold leading-none', cls)}>{children}</span>;
}

export type RowAction = {
  label: string;
  icon: Icon;
  onClick: () => void;
  tone?: 'danger' | 'active';
  /** Longer name for screen readers, e.g. "Edit Youth Camp". */
  ariaLabel?: string;
  disabled?: boolean;
  /**
   * Only the main admin sees this action. When not set, edit-type actions (Edit, Delete, Restore,
   * Publish/Unpublish, Hide/Show, Feature, Up/Down, Write-up, Cancel) count as main-admin only;
   * status actions like "Mark as Read" or "Approve" are for every admin.
   */
  mainAdminOnly?: boolean;
};

const MAIN_ADMIN_ACTION = /^(edit|delete|remove|restore|publish|unpublish|hide|show|feature|unfeature|up|down|move|write-up|cancel|pin|unpin)\b/i;
const isMainAdminAction = (a: RowAction) => a.mainAdminOnly ?? MAIN_ADMIN_ACTION.test(a.label);

type ItemProps = {
  /** Picture on the left (thumbnail, avatar or icon). */
  media?: ReactNode;
  title: ReactNode;
  /** Status and category labels under the title. */
  tags?: ReactNode;
  /** Facts like date, place, speaker: each wraps as a whole, never word by word. */
  meta?: ReactNode[];
  /** Extra text (a short description or message preview). */
  children?: ReactNode;
  actions?: RowAction[];
  /** Makes the row itself open something (e.g. a message). */
  onOpen?: () => void;
  selected?: boolean;
  className?: string;
};

/**
 * One item in an admin list. The title wraps instead of being cut off. Actions are labelled
 * buttons: along the bottom of the card on phones, on the right on computers.
 */
export function AdminListItem({ media, title, tags, meta, children, actions, onOpen, selected, className }: ItemProps) {
  const { isMainAdmin } = useAuth();
  actions = actions?.filter((a) => isMainAdmin || !isMainAdminAction(a));
  if (actions && actions.length === 0) actions = undefined;
  const body = (
    <>
      {!!media && <div className="shrink-0">{media}</div>}
      <div className="min-w-0 flex-1">
        <h3 className="text-base font-semibold leading-snug text-ink [overflow-wrap:anywhere]">{title}</h3>
        {!!tags && <div className="mt-2 flex flex-wrap gap-1.5">{tags}</div>}
        {!!meta?.length && (
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
            {meta.filter(Boolean).map((m, i) => <li key={i} className="inline-flex max-w-full items-center gap-1.5 [&_svg]:size-4 [&_svg]:shrink-0">{m}</li>)}
          </ul>
        )}
        {children}
      </div>
    </>
  );
  return (
    <li className={cn('overflow-hidden rounded-lg border bg-surface transition-colors', selected ? 'border-plum ring-1 ring-plum' : 'border-line', className)}>
      <div className="flex items-start gap-4 p-4 sm:p-5">
        {onOpen ? (
          <button type="button" onClick={onOpen} className="flex min-w-0 flex-1 items-start gap-4 text-left">{body}</button>
        ) : (
          body
        )}
        {!!actions?.length && (
          <div className="hidden shrink-0 items-center gap-1 sm:flex">
            {actions.map((a) => (
              <button
                key={a.label}
                type="button"
                onClick={a.onClick}
                disabled={a.disabled}
                aria-label={a.ariaLabel ?? a.label}
                title={a.label}
                className={cn(
                  'inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold transition-colors disabled:opacity-40',
                  a.tone === 'danger' ? 'text-muted hover:bg-danger-tint hover:text-danger' : a.tone === 'active' ? 'text-plum hover:bg-plum-tint' : 'text-body hover:bg-subtle hover:text-ink',
                )}
              >
                <a.icon className="size-[1.125rem]" aria-hidden="true" />
                <span className="hidden xl:inline">{a.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      {!!actions?.length && (
        <div
          className={cn(
            'grid border-t border-line sm:hidden [&>*]:border-line [&>*:not(:first-child)]:border-l',
            actions.length > 4 ? 'grid-cols-3 [&>*:nth-child(n+4)]:border-t [&>*:nth-child(4)]:border-l-0' : { 1: 'grid-cols-1', 2: 'grid-cols-2', 3: 'grid-cols-3', 4: 'grid-cols-4' }[actions.length],
          )}
        >
          {actions.map((a) => (
            <button
              key={a.label}
              type="button"
              onClick={a.onClick}
              disabled={a.disabled}
              aria-label={a.ariaLabel ?? a.label}
              className={cn(
                'inline-flex min-h-12 min-w-0 items-center justify-center gap-1.5 px-1 text-sm font-semibold transition-colors disabled:opacity-40',
                a.tone === 'danger' ? 'text-danger' : a.tone === 'active' ? 'text-plum' : 'text-body active:bg-subtle',
              )}
            >
              <a.icon className="size-[1.125rem] shrink-0" aria-hidden="true" />
              <span className="truncate">{a.label}</span>
            </button>
          ))}
        </div>
      )}
    </li>
  );
}

export function AdminList({ children, className }: { children: ReactNode; className?: string }) {
  return <ul className={cn('space-y-3', className)}>{children}</ul>;
}

/** Thumbnail for a list row (or a placeholder icon when there is no picture). */
export function RowThumb({ src, icon: IconCmp, alt = '' }: { src?: string | null; icon?: Icon; alt?: string }) {
  return (
    <div className="flex size-16 items-center justify-center overflow-hidden rounded-lg bg-subtle text-muted sm:size-[4.5rem]">
      {src ? <img src={src} alt={alt} loading="lazy" className="size-full object-cover" /> : IconCmp ? <IconCmp className="size-6" aria-hidden="true" /> : null}
    </div>
  );
}

export function AdminListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Loading" className="space-y-3">
      {Array.from({ length: rows }, (_, i) => <div key={i} className="h-28 animate-pulse rounded-lg bg-subtle" />)}
    </div>
  );
}

export function AdminEmpty({ icon: IconCmp, title, hint, action }: { icon?: Icon; title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-lg border border-dashed border-line-strong px-6 py-14 text-center">
      {!!IconCmp && <IconCmp className="mb-3 size-9 text-muted" aria-hidden="true" />}
      <p className="text-base font-semibold text-ink">{title}</p>
      {!!hint && <p className="mt-1 max-w-sm text-[0.9375rem] text-muted">{hint}</p>}
      {!!action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/** Previous / next with "Page 2 of 5". */
export function AdminPager({ page, totalPages, onChange }: { page: number; totalPages: number; onChange: (p: number) => void }) {
  if (totalPages <= 1) return null;
  return (
    <nav aria-label="Pages" className="mt-6 flex items-center justify-between gap-3">
      <AdminButton variant="secondary" onClick={() => onChange(Math.max(1, page - 1))} disabled={page <= 1}>Previous</AdminButton>
      <span className="text-[0.9375rem] text-muted tnum">Page {page} of {totalPages}</span>
      <AdminButton variant="secondary" onClick={() => onChange(Math.min(totalPages, page + 1))} disabled={page >= totalPages}>Next</AdminButton>
    </nav>
  );
}

/** Numbers at the top of a page: two to a row on phones, up to four on computers. */
export function StatGrid({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4', className)}>{children}</div>;
}

export function StatCard({ label, value, hint, icon: IconCmp, tone }: { label: string; value: ReactNode; hint?: ReactNode; icon?: Icon; tone?: 'success' | 'warning' | 'accent' }) {
  const chip = tone === 'success' ? 'bg-success-tint text-success' : tone === 'warning' ? 'bg-warning-tint text-warning' : 'bg-plum-tint text-plum';
  return (
    <div className="min-w-0 rounded-lg border border-line bg-surface p-4 sm:p-5">
      <div className="flex items-center gap-2">
        {!!IconCmp && (
          <span className={cn('inline-flex size-8 shrink-0 items-center justify-center rounded-full', chip)}>
            <IconCmp className="size-4" aria-hidden="true" />
          </span>
        )}
        <p className="text-sm font-semibold text-body">{label}</p>
      </div>
      <p className="mt-2 text-[1.75rem] font-bold leading-none text-ink tnum">{value}</p>
      {!!hint && <p className="mt-2 text-sm text-muted">{hint}</p>}
    </div>
  );
}

/** A note at the top of a page (e.g. how a feature works). */
export function AdminNote({ tone = 'neutral', children }: { tone?: 'neutral' | 'warning'; children: ReactNode }) {
  return (
    <div className={cn('mb-6 rounded-lg border px-4 py-3 text-[0.9375rem] leading-relaxed', tone === 'warning' ? 'border-warning/30 bg-warning-tint text-ink' : 'border-line bg-surface text-body')}>
      {children}
    </div>
  );
}

type DialogProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Buttons along the bottom (Cancel, Save). Always visible. */
  footer?: ReactNode;
  children: ReactNode;
  /** tall: a narrower, taller window for writing (the email composer). */
  size?: 'md' | 'lg' | 'tall';
  /** false: a click outside does not close it (use while there are unsaved changes). */
  dismissible?: boolean;
};

/**
 * Form dialog: full screen on phones (nothing squeezed), a centred panel on computers. Title bar
 * and buttons stay in view while the form scrolls. Escape and the X close it.
 */
export function AdminDialog({ open, onClose, title, footer, children, size = 'md', dismissible = true }: DialogProps) {
  const panel = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const opener = document.activeElement as HTMLElement | null;
    panel.current?.querySelector<HTMLElement>('input, textarea, select')?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); closeRef.current(); }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
      opener?.focus?.();
    };
  }, [open]);

  if (!open) return null;
  return createPortal(
    <div className="fixed inset-x-0 top-0 z-50 flex h-dvh items-stretch justify-center sm:items-center sm:p-6">
      <div className="absolute inset-0 hidden bg-night/60 sm:block" onClick={dismissible ? onClose : undefined} aria-hidden="true" />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn(
          'relative flex h-full w-full flex-col bg-surface text-ink sm:h-auto sm:rounded-xl sm:border sm:border-line',
          // One max-height per size: cn() does not merge conflicting classes.
          size === 'tall' ? 'sm:max-w-xl sm:min-h-[min(85dvh,46rem)] sm:max-h-[min(94dvh,62rem)]'
            : cn('sm:max-h-[min(90dvh,56rem)]', size === 'lg' ? 'sm:max-w-3xl' : 'sm:max-w-2xl'),
        )}
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-5 py-3 sm:px-6 sm:py-4">
          <h2 className="text-lg font-semibold sm:text-xl">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="inline-flex size-11 items-center justify-center rounded-lg text-muted hover:bg-subtle hover:text-ink">
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        <div className="admin-form min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6 sm:py-6">{children}</div>
        {!!footer && (
          <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-line bg-surface px-5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:flex-row sm:pb-4 sm:justify-end sm:px-6 sm:py-4 [&>*]:w-full sm:[&>*]:w-auto">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}

/** "Delete X?" with Cancel / Delete. */
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Delete',
  busy,
  onConfirm,
  onCancel,
  tone = 'danger',
}: {
  open: boolean;
  title: string;
  message: ReactNode;
  confirmLabel?: string;
  busy?: boolean;
  /** danger (default) for deleting; primary for a safe action such as sending a reminder. */
  tone?: 'danger' | 'primary';
  onConfirm: () => void;
  onCancel: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onCancel(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onCancel]);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end justify-center p-4 sm:items-center">
      <div className="absolute inset-0 bg-night/60" onClick={onCancel} aria-hidden="true" />
      <div role="alertdialog" aria-modal="true" aria-label={title} className="relative w-full max-w-md rounded-xl border border-line bg-surface p-6 text-ink">
        <h2 className="text-lg font-semibold">{title}</h2>
        <div className="mt-2 text-[0.9375rem] text-body">{message}</div>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <AdminButton variant="secondary" onClick={onCancel}>Cancel</AdminButton>
          <AdminButton variant={tone} onClick={onConfirm} loading={busy}>{confirmLabel}</AdminButton>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/**
 * Details of one item (a message, a person, a request): full screen on phones, a panel from the
 * right on computers, so the list behind keeps its full width. Escape and the X close it.
 */
export function AdminDrawer({
  open,
  onClose,
  title,
  subtitle,
  footer,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  subtitle?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}) {
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; }, [onClose]);
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); closeRef.current(); } };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [open]);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-x-0 top-0 z-50 flex h-dvh justify-end">
      <div className="absolute inset-0 hidden bg-night/50 sm:block" onClick={onClose} aria-hidden="true" />
      <aside role="dialog" aria-modal="true" aria-label={typeof title === 'string' ? title : 'Details'}
        className="relative flex h-full w-full flex-col bg-canvas text-ink sm:max-w-xl sm:border-l sm:border-line">
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-line bg-surface px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2 className="text-xl font-semibold leading-snug [overflow-wrap:anywhere]">{title}</h2>
            {!!subtitle && <div className="mt-2 flex flex-wrap gap-1.5 text-sm text-muted">{subtitle}</div>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-subtle hover:text-ink">
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
        {!!footer && (
          <div className="flex shrink-0 flex-col gap-2 border-t border-line bg-surface px-5 py-3 sm:flex-row sm:flex-wrap sm:px-6 sm:py-4 [&>*]:w-full sm:[&>*]:w-auto">{footer}</div>
        )}
      </aside>
    </div>,
    document.body,
  );
}

/** A labelled fact in a detail panel: "Email", "Phone", "Received". */
export function DetailField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="rounded-lg border border-line bg-surface px-4 py-3">
      <p className="text-sm font-semibold text-muted">{label}</p>
      <div className="mt-1 text-base text-ink [overflow-wrap:anywhere]">{children}</div>
    </div>
  );
}

/** Long text someone sent (a message, a prayer request), kept as they wrote it. */
export function DetailText({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="rounded-lg border border-line bg-surface px-4 py-4">
      <p className="text-sm font-semibold text-muted">{label}</p>
      <div className="mt-2 whitespace-pre-wrap text-base leading-relaxed text-ink [overflow-wrap:anywhere]">{children}</div>
    </div>
  );
}
