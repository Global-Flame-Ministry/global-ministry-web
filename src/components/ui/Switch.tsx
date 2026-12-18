import type { ReactNode } from 'react';
import { cn } from './cn';

const ON = { plum: 'bg-plum', danger: 'bg-danger', warning: 'bg-warning' } as const;

/** An on/off switch: a real button with role="switch", so it works by keyboard and screen reader. */
export function Switch({ checked, onToggle, children, tone = 'plum', disabled, className }: {
  checked: boolean; onToggle: () => void; children: ReactNode; tone?: keyof typeof ON; disabled?: boolean; className?: string;
}) {
  return (
    <button type="button" role="switch" aria-checked={checked} disabled={disabled} onClick={onToggle} className={cn('inline-flex items-center gap-3 rounded-md text-left text-sm text-body disabled:cursor-not-allowed disabled:opacity-50', className)}>
      <span aria-hidden="true" className={cn('relative h-6 w-11 shrink-0 rounded-full transition-colors', checked ? ON[tone] : 'bg-control')}>
        <span className={cn('absolute left-0.5 top-0.5 size-5 rounded-full bg-surface transition-transform motion-reduce:transition-none', checked && 'translate-x-5')} />
      </span>
      <span className="flex items-center gap-2">{children}</span>
    </button>
  );
}
