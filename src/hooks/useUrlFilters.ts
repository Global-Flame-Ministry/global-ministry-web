import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';

/**
 * List filters that live in the URL (?q=…&category=…&page=…), so a filtered view can be shared and
 * survives back/forward. Changing any filter except `page` resets to page 1.
 */
export function useUrlFilters() {
  const [params, setParams] = useSearchParams();
  const get = (k: string) => params.get(k) ?? '';
  const page = Math.max(1, Number(params.get('page')) || 1);

  const update = (next: Record<string, string | null>) => {
    const p = new URLSearchParams(params);
    for (const [k, v] of Object.entries(next)) {
      if (v) p.set(k, v);
      else p.delete(k);
    }
    if (!('page' in next)) p.delete('page');
    setParams(p);
  };

  return { get, page, update };
}

/** A search box's draft text, kept in step with the URL value when it changes (back/forward). */
export function useDraft(value: string) {
  const [draft, setDraft] = useState(value);
  const [last, setLast] = useState(value);
  if (last !== value) {
    setLast(value);
    setDraft(value);
  }
  return [draft, setDraft] as const;
}
