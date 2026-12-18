import { useState } from 'react';
import { cn } from './cn';
import { Button } from './Button';

/** Google map that loads only when asked (the embed is ~1 MB of script on slow data). */
export function MapFacade({ query, title, className }: { query: string; title: string; className?: string }) {
  const [on, setOn] = useState(false);
  const q = encodeURIComponent(query);
  return (
    <div className={cn('relative aspect-[4/3] overflow-hidden rounded-lg border border-line bg-subtle sm:aspect-[16/10]', className)}>
      {on ? (
        <iframe src={`https://www.google.com/maps?q=${q}&output=embed`} title={title} loading="lazy" className="absolute inset-0 size-full" allowFullScreen />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center">
          <p className="max-w-xs text-[0.9375rem] text-body">The map loads from Google when you ask for it.</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Button variant="secondary" onClick={() => setOn(true)}>Show the map</Button>
            <a href={`https://www.google.com/maps/search/?api=1&query=${q}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-semibold text-plum underline underline-offset-4">
              Open Google Maps<span className="sr-only"> (opens in a new tab)</span>
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
