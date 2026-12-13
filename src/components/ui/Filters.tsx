import { type FormEvent } from 'react';
import { Button } from './Button';
import { TextField } from './Field';
import { cn } from './cn';

/** Toggle buttons for one filter (aria-pressed); the first option is usually "All". */
export function FilterChips({ label, options, value, onChange, className }: {
  label: string;
  options: Array<{ value: string; label: string }>;
  value: string;
  onChange: (v: string) => void;
  className?: string;
}) {
  if (options.length <= 1) return null;
  return (
    <div role="group" aria-label={label} className={cn('flex flex-wrap gap-2', className)}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value || 'all'}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.value)}
            className={cn(
              'min-h-10 rounded-md border px-3.5 text-[0.9375rem] font-medium transition-colors',
              on ? 'border-plum bg-plum text-on-accent' : 'border-line bg-surface text-body hover:border-line-strong hover:text-ink',
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** A search form (role=search) with a visible label and a button. */
export function SearchBox({ label, value, onChange, onSubmit, placeholder, className }: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  onSubmit: (v: string) => void;
  placeholder?: string;
  className?: string;
}) {
  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit(value.trim());
  };
  return (
    <form role="search" onSubmit={submit} className={cn('flex max-w-2xl flex-col gap-3 xs:flex-row xs:items-end', className)}>
      <TextField label={label} type="search" name="q" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} wrapperClassName="flex-1" />
      <Button type="submit">Search</Button>
    </form>
  );
}
