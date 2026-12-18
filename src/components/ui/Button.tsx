import { forwardRef, type AnchorHTMLAttributes, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { cn } from './cn';
import { buttonClasses, type ButtonSize, type ButtonVariant } from './buttonStyles';


type Common = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Full width (forms, phone CTAs). */
  block?: boolean;
  /** Shows a spinner, disables the button and announces "busy". */
  loading?: boolean;
  icon?: ReactNode;
  children?: ReactNode;
};

type ButtonProps = Common & ButtonHTMLAttributes<HTMLButtonElement>;

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', block, loading, icon, className, children, disabled, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(buttonClasses(variant, size, block), className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <Spinner /> : icon}
      {children}
    </button>
  );
});

type LinkButtonProps = Common &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & {
    /** In-app route (uses the router). */
    to?: string;
    /** Router state for `to` links, e.g. { from: '/youth' } so login returns there. */
    state?: unknown;
    /** External or tel:/mailto: link. External http(s) links open in a new tab. */
    href?: string;
  };

/** A link that looks like a button. Use for navigation; use <Button> for actions. */
export function LinkButton({ variant = 'primary', size = 'md', block, icon, to, href, state, className, children, ...rest }: LinkButtonProps) {
  const cls = cn(buttonClasses(variant, size, block), className);
  if (to) {
    return (
      <Link to={to} state={state} className={cls} {...rest}>
        {icon}
        {children}
      </Link>
    );
  }
  const external = !!href && /^https?:\/\//.test(href);
  return (
    <a href={href} className={cls} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})} {...rest}>
      {icon}
      {children}
    </a>
  );
}

/** Text link with an arrow ("Browse all messages →"). */
export function ArrowLink({ to, children, className }: { to: string; children: ReactNode; className?: string }) {
  return (
    <Link
      to={to}
      className={cn(
        'group inline-flex items-center gap-1.5 font-semibold text-plum underline-offset-4 hover:underline [.on-night_&]:text-on-night',
        className,
      )}
    >
      {children}
      <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">→</span>
    </Link>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <svg className={cn('size-4 animate-spin', className)} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
