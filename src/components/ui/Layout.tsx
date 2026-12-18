import type { ElementType, HTMLAttributes, ReactNode } from 'react';
import { cn } from './cn';
import { useRevealRef } from '../../hooks/useRevealRef';

type ContainerProps = HTMLAttributes<HTMLDivElement> & {
  /** wide = 1280px content (default), narrow = 768px reading width. */
  size?: 'wide' | 'narrow';
};

/** Centres content with the site gutters: 20px on phones, 32px on tablets, 1280px max. */
export function Container({ size = 'wide', className, ...rest }: ContainerProps) {
  return (
    <div
      className={cn('mx-auto w-full px-5 sm:px-8', size === 'wide' ? 'max-w-7xl' : 'max-w-3xl', className)}
      {...rest}
    />
  );
}

type SectionProps = HTMLAttributes<HTMLElement> & {
  as?: ElementType;
  /** canvas = off-white page (default), surface = white band, night = the one dark band per page. */
  tone?: 'canvas' | 'surface' | 'night';
  /** Vertical rhythm: sm 48/64px, md 72/96px, lg 96/128px (phone/desktop). */
  space?: 'sm' | 'md' | 'lg' | 'none';
  /** Fade the content in on first scroll into view (default true). */
  reveal?: boolean;
  children: ReactNode;
};

const SPACE = {
  none: '',
  sm: 'py-[var(--section-y-sm)]',
  md: 'py-[var(--section-y)]',
  lg: 'py-[var(--section-y-lg)]',
} as const;

const TONE = {
  canvas: 'bg-canvas',
  surface: 'bg-surface border-y border-line',
  night: 'on-night bg-night text-on-night [&_h1]:text-on-night [&_h2]:text-on-night [&_h3]:text-on-night',
} as const;

/**
 * A page band. Its content rises and fades in the first time it scrolls into view (see Reveal); the
 * band's background stays put. `reveal={false}` turns that off.
 */
export function Section({ as: Tag = 'section', tone = 'canvas', space = 'md', reveal = true, className, ...rest }: SectionProps) {
  const ref = useRevealRef<HTMLElement>(reveal);
  return (
    <Tag
      ref={ref}
      data-reveal-stagger={reveal ? '' : undefined}
      className={cn(TONE[tone], SPACE[space], className)}
      {...rest}
    />
  );
}

type HeadingProps = {
  eyebrow?: ReactNode;
  title: ReactNode;
  lead?: ReactNode;
  /** Right-aligned link or control on wide screens ("Browse all messages"). */
  action?: ReactNode;
  as?: 'h1' | 'h2';
  id?: string;
  className?: string;
};

/** A section's heading block. The eyebrow is optional: use it sparingly. */
export function SectionHeading({ eyebrow, title, lead, action, as: H = 'h2', id, className }: HeadingProps) {
  return (
    <div className={cn('mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between lg:mb-10', className)}>
      <div className="max-w-2xl">
        {!!eyebrow && <Eyebrow className="mb-3">{eyebrow}</Eyebrow>}
        <H id={id} className={H === 'h1' ? 'text-3xl sm:text-4xl' : 'text-2xl sm:text-[2.25rem] sm:leading-[1.15]'}>
          {title}
        </H>
        {!!lead && <p className="mt-3 text-lg text-body">{lead}</p>}
      </div>
      {!!action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/** Small uppercase label above a heading. Plum on light, gold on dark. */
export function Eyebrow({ className, ...rest }: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn(
        'text-xs font-semibold uppercase tracking-[0.12em] text-plum [.on-night_&]:text-gold',
        className,
      )}
      {...rest}
    />
  );
}

/** Visually hidden but read by screen readers. */
export function VisuallyHidden({ children }: { children: ReactNode }) {
  return <span className="sr-only">{children}</span>;
}
