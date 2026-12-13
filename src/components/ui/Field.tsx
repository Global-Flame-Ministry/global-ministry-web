import {
  forwardRef,
  useId,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { cn } from './cn';

/**
 * Form fields: the label always sits above, hint below the label, error under the control.
 * Errors are linked with aria-describedby and aria-invalid, and announced as they appear.
 * All controls forwardRef, so react-hook-form's register() works directly.
 */

type FieldShellProps = {
  id: string;
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  required?: boolean;
  /** Hide the label visually (search boxes); screen readers still get it. */
  hideLabel?: boolean;
  /** Light text for fields placed on the dark band. */
  onNight?: boolean;
  className?: string;
  children: ReactNode;
};

export function FieldShell({ id, label, hint, error, required, hideLabel, onNight, className, children }: FieldShellProps) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label
        htmlFor={id}
        className={cn('text-sm font-semibold', onNight ? 'text-on-night' : 'text-ink', hideLabel && 'sr-only')}
      >
        {label}
        {!!required && (
          <span className="ml-0.5 text-danger" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {!!hint && (
        <p id={`${id}-hint`} className={cn('-mt-0.5 text-sm', onNight ? 'text-on-night-muted' : 'text-muted')}>
          {hint}
        </p>
      )}
      {children}
      {!!error && (
        <p id={`${id}-error`} role="alert" className="flex items-start gap-1.5 text-sm font-medium text-danger">
          <svg viewBox="0 0 16 16" className="mt-0.5 size-4 shrink-0" fill="currentColor" aria-hidden="true">
            <path d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1Zm-.75 3.5h1.5v5h-1.5v-5Zm0 6h1.5V12h-1.5v-1.5Z" />
          </svg>
          {error}
        </p>
      )}
    </div>
  );
}

const controlClasses = (invalid?: boolean) =>
  cn(
    'w-full rounded-md border bg-surface px-3.5 py-2.5 text-base text-ink placeholder:text-muted/80',
    'transition-colors focus:outline-none focus-visible:outline-none focus:ring-2 focus:ring-plum/25',
    'disabled:cursor-not-allowed disabled:bg-subtle disabled:text-muted',
    invalid ? 'border-danger focus:border-danger focus:ring-danger/20' : 'border-control focus:border-plum',
  );

function describedBy(id: string, hint?: ReactNode, error?: ReactNode) {
  return [hint ? `${id}-hint` : '', error ? `${id}-error` : ''].filter(Boolean).join(' ') || undefined;
}

type Base = { label: ReactNode; hint?: ReactNode; error?: ReactNode; hideLabel?: boolean; onNight?: boolean; wrapperClassName?: string };

export const TextField = forwardRef<HTMLInputElement, Base & InputHTMLAttributes<HTMLInputElement>>(function TextField(
  { label, hint, error, hideLabel, onNight, wrapperClassName, id, className, required, ...rest },
  ref,
) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <FieldShell id={fid} label={label} hint={hint} error={error} required={required} hideLabel={hideLabel} onNight={onNight} className={wrapperClassName}>
      <input
        ref={ref}
        id={fid}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(fid, hint, error)}
        className={cn(controlClasses(!!error), className)}
        {...rest}
      />
    </FieldShell>
  );
});

export const TextArea = forwardRef<HTMLTextAreaElement, Base & TextareaHTMLAttributes<HTMLTextAreaElement>>(function TextArea(
  { label, hint, error, hideLabel, onNight, wrapperClassName, id, className, required, rows = 4, ...rest },
  ref,
) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <FieldShell id={fid} label={label} hint={hint} error={error} required={required} hideLabel={hideLabel} onNight={onNight} className={wrapperClassName}>
      <textarea
        ref={ref}
        id={fid}
        rows={rows}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(fid, hint, error)}
        className={cn(controlClasses(!!error), 'resize-y', className)}
        {...rest}
      />
    </FieldShell>
  );
});

export const SelectField = forwardRef<HTMLSelectElement, Base & SelectHTMLAttributes<HTMLSelectElement>>(function SelectField(
  { label, hint, error, hideLabel, onNight, wrapperClassName, id, className, required, children, ...rest },
  ref,
) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <FieldShell id={fid} label={label} hint={hint} error={error} required={required} hideLabel={hideLabel} onNight={onNight} className={wrapperClassName}>
      <div className="relative">
        <select
          ref={ref}
          id={fid}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(fid, hint, error)}
          className={cn(controlClasses(!!error), 'appearance-none pr-10', className)}
          {...rest}
        >
          {children}
        </select>
        <svg className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </FieldShell>
  );
});

type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & { label: ReactNode; hint?: ReactNode; error?: ReactNode };

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { label, hint, error, id, className, ...rest },
  ref,
) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <div className="flex items-start gap-3">
        <input
          ref={ref}
          id={fid}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(fid, hint, error)}
          className="mt-1 size-5 shrink-0 rounded border-control accent-[var(--color-plum)]"
          {...rest}
        />
        <label htmlFor={fid} className="text-base text-body">
          {label}
          {!!hint && (
            <span id={`${fid}-hint`} className="block text-sm text-muted">
              {hint}
            </span>
          )}
        </label>
      </div>
      {!!error && (
        <p id={`${fid}-error`} role="alert" className="pl-8 text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
});

type ChoiceOption = { value: string; label: ReactNode; hint?: ReactNode };
type ChoiceGroupProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  legend: ReactNode;
  options: ChoiceOption[];
  error?: ReactNode;
  required?: boolean;
  /** Two columns from the small breakpoint up. */
  columns?: boolean;
};

/**
 * Radio buttons drawn as bordered choices, inside a fieldset with a legend. Spread
 * react-hook-form's register(name) onto it: the same props go to every radio.
 */
export const ChoiceGroup = forwardRef<HTMLInputElement, ChoiceGroupProps>(function ChoiceGroup(
  { legend, options, error, required, columns = true, className, name, ...rest },
  ref,
) {
  const gid = useId();
  return (
    <fieldset className={cn('flex flex-col gap-2', className)} aria-describedby={error ? `${gid}-error` : undefined}>
      <legend className="mb-1 text-[0.9375rem] font-semibold text-ink">
        {legend}
        {!!required && <span className="text-danger" aria-hidden="true"> *</span>}
      </legend>
      <div className={cn('grid gap-2', columns && 'sm:grid-cols-2')}>
        {options.map((o) => {
          const oid = `${gid}-${o.value}`;
          return (
            <label
              key={o.value}
              htmlFor={oid}
              className="flex cursor-pointer items-start gap-3 rounded-md border border-control bg-surface p-3.5 transition-colors hover:border-ink has-[:checked]:border-plum has-[:checked]:bg-plum-tint"
            >
              <input
                ref={ref}
                id={oid}
                type="radio"
                name={name}
                value={o.value}
                aria-invalid={error ? true : undefined}
                className="mt-0.5 size-5 shrink-0 accent-[var(--color-plum)]"
                {...rest}
              />
              <span className="text-base text-ink">
                {o.label}
                {!!o.hint && <span className="block text-sm text-muted">{o.hint}</span>}
              </span>
            </label>
          );
        })}
      </div>
      {!!error && (
        <p id={`${gid}-error`} role="alert" className="text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </fieldset>
  );
});

/** Password input with a Show/Hide button. Same props as TextField. */
export const PasswordField = forwardRef<HTMLInputElement, Base & Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>>(function PasswordField(
  { label, hint, error, hideLabel, onNight, wrapperClassName, id, className, required, ...rest },
  ref,
) {
  const auto = useId();
  const fid = id ?? auto;
  const [shown, setShown] = useState(false);
  return (
    <FieldShell id={fid} label={label} hint={hint} error={error} required={required} hideLabel={hideLabel} onNight={onNight} className={wrapperClassName}>
      <div className="relative">
        <input
          ref={ref}
          id={fid}
          type={shown ? 'text' : 'password'}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(fid, hint, error)}
          className={cn(controlClasses(!!error), 'pr-20', className)}
          {...rest}
        />
        <button
          type="button"
          onClick={() => setShown((s) => !s)}
          aria-controls={fid}
          aria-pressed={shown}
          className="absolute inset-y-1 right-1 rounded px-3 text-sm font-semibold text-plum hover:bg-subtle"
        >
          {shown ? 'Hide' : 'Show'}
          <span className="sr-only"> password</span>
        </button>
      </div>
    </FieldShell>
  );
});
