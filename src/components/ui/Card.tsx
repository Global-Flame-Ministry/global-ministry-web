import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from './cn';

type CardProps = HTMLAttributes<HTMLDivElement> & {
  /**
   * default = white card with a hairline border; interactive = the same, with a hover state (wrap in a link);
   * flat = quiet fill, no border (quotes, notes); night = for the dark band.
   */
  variant?: 'default' | 'interactive' | 'flat' | 'night';
  padding?: 'none' | 'sm' | 'md' | 'lg';
  /**
   * Forms: on phones the card runs to the screen edges (inside a Container) with 20 px padding,
   * so the form is wide enough for full-width controls like the Turnstile bar. From sm up it is
   * the normal card.
   */
  edgeOnPhone?: boolean;
};

const VARIANT = {
  default: 'bg-surface border border-line',
  interactive: 'bg-surface border border-line transition-colors hover:border-line-strong group-hover:border-line-strong',
  flat: 'bg-subtle',
  night: 'bg-night-2 border border-night-line text-on-night',
} as const;

const PADDING = { none: '', sm: 'p-4', md: 'p-5 sm:p-6', lg: 'p-6 sm:p-8' } as const;

const EDGE_ON_PHONE = '-mx-5 border-x-0 px-5 py-6 sm:mx-0 sm:rounded-lg sm:border-x sm:p-8';

export function Card({ variant = 'default', padding = 'md', edgeOnPhone, className, ...rest }: CardProps) {
  return (
    <div
      className={cn(VARIANT[variant], edgeOnPhone ? EDGE_ON_PHONE : cn('rounded-lg', PADDING[padding]), className)}
      {...rest}
    />
  );
}

type TagProps = {
  tone?: 'neutral' | 'plum' | 'success' | 'warning' | 'danger' | 'night';
  children: ReactNode;
  className?: string;
};

const TAG = {
  neutral: 'bg-subtle text-body',
  plum: 'bg-plum-tint text-plum',
  success: 'bg-success-tint text-success',
  warning: 'bg-warning-tint text-warning',
  danger: 'bg-danger-tint text-danger',
  night: 'bg-white/10 text-on-night',
} as const;

/** Small pill label: status, category, scripture. The only pill shape on the site. */
export function Tag({ tone = 'neutral', children, className }: TagProps) {
  return (
    <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold', TAG[tone], className)}>
      {children}
    </span>
  );
}

/** "Category · Video · 58 min" style metadata line. Falsy parts are skipped. */
export function MetaLine({ parts, className }: { parts: Array<ReactNode | null | undefined | false>; className?: string }) {
  const shown = parts.filter((p) => p !== null && p !== undefined && p !== false && p !== '');
  return (
    <p className={cn('text-sm text-muted', className)}>
      {shown.map((p, i) => (
        <span key={i}>
          {i > 0 && <span aria-hidden="true"> · </span>}
          {p}
        </span>
      ))}
    </p>
  );
}
