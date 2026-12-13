import { Link } from 'react-router-dom';
import type { SermonDto } from '../../types';
import { cldSrcSet, cldUrl, isCloudinaryImage } from '../../utils/cloudinary';
import { youTubeThumbnail } from '../../utils/youtube';
import { sermonDate, sermonPath } from '../../utils/sermonFormat';
import { CATEGORY_LABEL } from '../../content/church';
import { cn } from '../ui/cn';
import { Skeleton } from '../ui/States';


/** The message's artwork, else its YouTube frame, else a quiet placeholder. */
export function SermonThumb({ sermon, width, className, priority }: { sermon: SermonDto; width: number; className?: string; priority?: boolean }) {
  const h = Math.round((width * 9) / 16);
  const cld = isCloudinaryImage(sermon.imageUrl);
  const src = cld ? cldUrl(sermon.imageUrl, { width, height: h, crop: 'fill' }) : sermon.imageUrl || youTubeThumbnail(sermon.videoUrl);
  return (
    <div className={cn('relative aspect-video overflow-hidden bg-subtle', className)}>
      {src ? (
        <img
          src={src}
          srcSet={cld ? cldSrcSet(sermon.imageUrl, width, { height: h, crop: 'fill' }) : undefined}
          sizes={`${width}px`}
          width={width}
          height={h}
          alt=""
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          className="absolute inset-0 size-full object-cover"
          onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
        />
      ) : (
        <span className="absolute inset-0 flex items-center justify-center text-sm text-muted">Global Flame Ministry</span>
      )}
    </div>
  );
}

type Props = { sermon: SermonDto; layout?: 'stack' | 'row'; headingLevel?: 'h2' | 'h3' };

/** A message in a grid (stack) or a compact list (row: thumbnail left on phones). */
export function SermonCard({ sermon, layout = 'stack', headingLevel: H = 'h3' }: Props) {
  const meta = [CATEGORY_LABEL[sermon.category] ?? sermon.category, sermon.videoUrl ? 'Video' : sermon.audioUrl ? 'Audio' : null]
    .filter(Boolean)
    .join(' · ');
  return (
    <Link
      to={sermonPath(sermon)}
      className={cn(
        'group flex overflow-hidden rounded-lg border border-line bg-surface transition-colors hover:border-line-strong',
        layout === 'row' ? 'flex-row items-stretch' : 'flex-col',
      )}
    >
      <SermonThumb sermon={sermon} width={layout === 'row' ? 240 : 480} className={layout === 'row' ? 'w-32 shrink-0 sm:w-44' : undefined} />
      <div className={cn('flex flex-1 flex-col', layout === 'row' ? 'justify-center p-3.5 sm:p-4' : 'p-5')}>
        <p className="text-xs font-semibold uppercase tracking-[0.1em] text-plum">{meta}</p>
        <H className={cn('mt-1.5 font-semibold tracking-[-0.01em] text-ink group-hover:underline group-hover:decoration-line-strong group-hover:underline-offset-4', layout === 'row' ? 'text-base leading-snug' : 'text-lg leading-snug')}>
          {sermon.title}
        </H>
        <p className="mt-1.5 text-sm text-muted">
          {sermon.speaker}
          <span aria-hidden="true"> · </span>
          <time dateTime={sermon.sermonDate}>{sermonDate(sermon)}</time>
        </p>
      </div>
    </Link>
  );
}

export function SermonCardSkeleton({ layout = 'stack' }: { layout?: 'stack' | 'row' }) {
  return (
    <div className={cn('overflow-hidden rounded-lg border border-line bg-surface', layout === 'row' ? 'flex' : '')}>
      <Skeleton className={cn('rounded-none', layout === 'row' ? 'aspect-video w-32 sm:w-44' : 'aspect-video w-full')} />
      <div className="flex-1 space-y-2.5 p-5">
        <Skeleton className="h-3 w-1/3" />
        <Skeleton className="h-5 w-4/5" />
        <Skeleton className="h-3.5 w-1/2" />
      </div>
    </div>
  );
}
