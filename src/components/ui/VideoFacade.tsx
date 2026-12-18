import { useState } from 'react';
import { getYouTubeId, youTubeEmbedUrl } from '../../utils/youtube';
import { cn } from './cn';

type Props = {
  url: string;
  title: string;
  /** Poster to show before play; defaults to YouTube's own thumbnail. */
  poster?: string | null;
  className?: string;
};

/**
 * Click-to-load YouTube player. Shows a poster and a play button; the iframe (≈1 MB of YouTube
 * script) loads only when the visitor presses play. Uses the privacy-enhanced nocookie host.
 */
export function VideoFacade({ url, title, poster, className }: Props) {
  const [playing, setPlaying] = useState(false);
  const id = getYouTubeId(url);
  if (!id) return null;
  const thumb = poster || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

  return (
    <div className={cn('relative aspect-video overflow-hidden rounded-lg bg-night', className)}>
      {playing ? (
        <iframe
          src={youTubeEmbedUrl(url, false)!.replace('playsinline=1', 'playsinline=1&autoplay=1')}
          title={title}
          className="absolute inset-0 size-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      ) : (
        <button
          type="button"
          onClick={() => setPlaying(true)}
          className="group absolute inset-0 size-full"
          aria-label={`Play video: ${title}`}
        >
          <img src={thumb} alt="" className="absolute inset-0 size-full object-cover" loading="lazy" decoding="async" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />
          <span className="absolute inset-0 bg-night/25 transition-colors group-hover:bg-night/15" aria-hidden="true" />
          <span
            className="absolute left-1/2 top-1/2 inline-flex size-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-night transition-transform group-hover:scale-105 sm:size-20"
            aria-hidden="true"
          >
            <svg viewBox="0 0 24 24" className="ml-1 size-7 sm:size-8" fill="currentColor">
              <path d="M8 5.5v13a.5.5 0 0 0 .77.42l10.2-6.5a.5.5 0 0 0 0-.84L8.77 5.08A.5.5 0 0 0 8 5.5Z" />
            </svg>
          </span>
          <span className="absolute bottom-3 left-3 rounded-md bg-night/80 px-2.5 py-1 text-xs font-semibold text-on-night" aria-hidden="true">
            Loads YouTube when you press play
          </span>
        </button>
      )}
    </div>
  );
}
