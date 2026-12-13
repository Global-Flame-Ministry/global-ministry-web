import { useRef, type KeyboardEvent } from 'react';
import { cn } from './cn';

type Tab<K extends string> = { key: K; label: string };

/**
 * Accessible tab list (WAI-ARIA tabs pattern): arrow keys, Home and End move between tabs;
 * only the selected tab is in the Tab order. Pair each panel with <TabPanel>.
 */
export function TabList<K extends string>({ id, tabs, value, onChange, label, className }: {
  id: string; tabs: Tab<K>[]; value: K; onChange: (k: K) => void; label: string; className?: string;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: KeyboardEvent, i: number) => {
    const last = tabs.length - 1;
    const next = { ArrowRight: i === last ? 0 : i + 1, ArrowLeft: i === 0 ? last : i - 1, Home: 0, End: last }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    onChange(tabs[next].key);
    refs.current[next]?.focus();
  };
  return (
    <div role="tablist" aria-label={label} className={cn('flex gap-1 overflow-x-auto border-b border-line', className)}>
      {tabs.map((t, i) => {
        const selected = t.key === value;
        return (
          <button
            key={t.key}
            ref={(el) => { refs.current[i] = el; }}
            id={`${id}-tab-${t.key}`}
            role="tab"
            type="button"
            aria-selected={selected}
            aria-controls={`${id}-panel-${t.key}`}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(t.key)}
            onKeyDown={(e) => onKey(e, i)}
            className={cn(
              '-mb-px shrink-0 border-b-2 px-4 py-3 text-[0.9375rem] font-semibold transition-colors',
              selected ? 'border-plum text-ink' : 'border-transparent text-muted hover:text-ink',
            )}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
}

export function TabPanel({ id, tab, children, className }: { id: string; tab: string; children: React.ReactNode; className?: string }) {
  return (
    <div role="tabpanel" id={`${id}-panel-${tab}`} aria-labelledby={`${id}-tab-${tab}`} tabIndex={0} className={cn('outline-none', className)}>
      {children}
    </div>
  );
}
