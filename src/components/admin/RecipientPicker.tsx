import { useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Check, ChevronDown, Search, UserPlus, X } from 'lucide-react';
import type { BulkEmailRecipientOption } from '../../types';
import { cn } from '../ui/cn';
import { addEmails, emailKey as key, removeEmails, splitEmails } from './recipientEmails';

/**
 * Who gets a custom email: a searchable list of registered members on top (pick one at a time,
 * or add everyone shown), and the address box underneath, where addresses can also be typed.
 * Picking fills the box; the box is what is sent.
 */
export function RecipientPicker({ value, onChange, members, loading, error, inputClassName }: {
  value: string;
  onChange: (next: string) => void;
  /** Registered members; undefined hides the list (only the main admin may see it). */
  members?: BulkEmailRecipientOption[];
  loading?: boolean;
  error?: boolean;
  inputClassName?: string;
}) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listId = useId();
  const boxId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  const chosen = useMemo(() => new Set(splitEmails(value).map(key)), [value]);
  const count = chosen.size;

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = members ?? [];
    return q
      ? list.filter((m) => m.email.toLowerCase().includes(q) || m.name.toLowerCase().includes(q) || (m.module ?? '').toLowerCase().includes(q))
      : list;
  }, [members, query]);

  const allShownChosen = shown.length > 0 && shown.every((m) => chosen.has(key(m.email)));

  const toggle = (m: BulkEmailRecipientOption) =>
    onChange(chosen.has(key(m.email)) ? removeEmails(value, [m.email]) : addEmails(value, [m.email]));

  const toggleAllShown = () =>
    onChange(allShownChosen ? removeEmails(value, shown.map((m) => m.email)) : addEmails(value, shown.map((m) => m.email)));

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((i) => Math.min(i + 1, shown.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)); }
    else if (e.key === 'Enter' && open && shown[active]) { e.preventDefault(); toggle(shown[active]); }
    else if (e.key === 'Escape' && open) { e.preventDefault(); e.stopPropagation(); setOpen(false); }
  };

  const showList = members !== undefined || loading || error;

  return (
    <div className="space-y-3">
      {!!showList && (
        <div className="relative">
          <label htmlFor={`${listId}-input`} className="mb-1.5 block text-xs font-bold text-body">Pick registered members</label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input
              ref={inputRef}
              id={`${listId}-input`}
              type="text"
              role="combobox"
              aria-expanded={open}
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={open && shown[active] ? `${listId}-${active}` : undefined}
              autoComplete="off"
              value={query}
              onChange={(e) => { setQuery(e.target.value); setActive(0); setOpen(true); }}
              onFocus={() => setOpen(true)}
              onBlur={() => setOpen(false)}
              onKeyDown={onKeyDown}
              placeholder={loading ? 'Loading members…' : 'Search by name or email'}
              disabled={loading || error}
              className={cn('w-full rounded-lg border py-3 pl-9 pr-10 text-sm outline-none', inputClassName)}
            />
            <button
              type="button"
              tabIndex={-1}
              aria-label={open ? 'Hide members' : 'Show members'}
              onMouseDown={(e) => { e.preventDefault(); setOpen((o) => !o); inputRef.current?.focus(); }}
              disabled={loading || error}
              className="absolute right-1 top-1/2 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-md text-muted hover:text-ink"
            >
              <ChevronDown className={cn('size-4 transition-transform', open && 'rotate-180')} aria-hidden="true" />
            </button>
          </div>
          {!!error && <p className="mt-1 text-xs text-danger">The member list could not be loaded. You can still type addresses below.</p>}

          {!!open && !loading && !error && (
            <div className="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-lg border border-line bg-surface shadow-lg">
              <div className="flex items-center justify-between gap-2 border-b border-line px-3 py-2">
                <span className="text-xs text-muted">
                  {shown.length} {shown.length === 1 ? 'member' : 'members'}{query.trim() ? ' found' : ''}
                </span>
                {shown.length > 0 && (
                  <button
                    type="button"
                    onMouseDown={(e) => { e.preventDefault(); toggleAllShown(); }}
                    className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold text-plum hover:bg-subtle"
                  >
                    {allShownChosen ? <><X className="size-3.5" aria-hidden="true" />Remove all{query.trim() ? ' found' : ''}</>
                      : <><UserPlus className="size-3.5" aria-hidden="true" />Select all{query.trim() ? ' found' : ''} ({shown.length})</>}
                  </button>
                )}
              </div>
              <ul id={listId} role="listbox" aria-multiselectable="true" aria-label="Registered members" className="max-h-64 overflow-y-auto py-1">
                {shown.length === 0 ? (
                  <li className="px-3 py-3 text-sm text-muted">No member matches “{query}”.</li>
                ) : shown.map((m, i) => {
                  const selected = chosen.has(key(m.email));
                  return (
                    <li
                      key={m.email}
                      id={`${listId}-${i}`}
                      role="option"
                      aria-selected={selected}
                      onMouseDown={(e) => { e.preventDefault(); toggle(m); }}
                      onMouseEnter={() => setActive(i)}
                      className={cn('flex cursor-pointer items-center gap-3 px-3 py-2 text-sm', i === active && 'bg-subtle')}
                    >
                      <span className={cn('flex size-4 shrink-0 items-center justify-center rounded border', selected ? 'border-plum bg-plum text-on-accent' : 'border-control')} aria-hidden="true">
                        {!!selected && <Check className="size-3" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium text-ink">{m.name || m.email}</span>
                        {!!m.name && <span className="block truncate text-xs text-muted">{m.email}</span>}
                      </span>
                      {!!m.module && <span className="shrink-0 text-xs text-muted">{m.module}</span>}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      )}

      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label htmlFor={boxId} className="text-xs font-bold text-body">Email addresses *</label>
          <span className="text-xs text-muted">{count} {count === 1 ? 'recipient' : 'recipients'}</span>
        </div>
        <textarea
          id={boxId}
          rows={4}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="john@example.com, jane@example.com"
          className={cn('w-full resize-y rounded-lg border px-4 py-3 text-sm outline-none', inputClassName)}
        />
        <p className="mt-1 text-xs text-body">
          {showList ? 'Pick members above or type addresses here, separated by commas.' : 'Separate multiple emails with commas.'}
          {count > 30 ? ' Tip: a short list reaches the main inbox more often than a long one.' : ''}
        </p>
      </div>
    </div>
  );
}
