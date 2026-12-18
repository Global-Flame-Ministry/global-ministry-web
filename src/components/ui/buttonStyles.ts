import { cn } from './cn';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'on-night' | 'on-night-outline' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

const BASE =
  'inline-flex items-center justify-center gap-2 rounded-md font-semibold whitespace-nowrap select-none ' +
  'transition-colors duration-150 disabled:cursor-not-allowed aria-disabled:cursor-not-allowed';

const VARIANT: Record<ButtonVariant, string> = {
  primary: 'bg-plum text-on-accent hover:bg-plum-hover disabled:bg-line-strong disabled:text-muted',
  secondary:
    'bg-surface text-ink border border-control hover:border-ink hover:bg-subtle disabled:text-muted disabled:border-line',
  ghost: 'text-plum hover:bg-subtle disabled:text-muted',
  'on-night': 'bg-on-night text-night hover:bg-white disabled:opacity-60',
  'on-night-outline': 'border border-on-night/40 text-on-night hover:border-on-night hover:bg-white/5',
  danger: 'bg-danger text-on-accent hover:bg-danger-hover disabled:opacity-60',
};

const SIZE: Record<ButtonSize, string> = {
  sm: 'min-h-10 px-3.5 text-sm',
  md: 'min-h-11 px-5 text-[0.9375rem]',
  lg: 'min-h-12 px-6 text-base',
};

export function buttonClasses(variant: ButtonVariant = 'primary', size: ButtonSize = 'md', block = false) {
  return cn(BASE, VARIANT[variant], SIZE[size], block && 'w-full');
}
