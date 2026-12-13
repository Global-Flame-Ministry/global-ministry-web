import { Link } from 'react-router-dom';
import type { AnnouncementDto, BlogPostResponseDto, BookDto, HeroSlide } from '../../types';
import { cldSrcSet, cldUrl, isCloudinaryImage } from '../../utils/cloudinary';
import { getClipPoster } from '../../utils/clipPoster';
import { formatDate } from '../../utils/dates';
import { cn } from '../ui/cn';
import { Skeleton } from '../ui/States';

/**
 * Small cards for the Home previews (blog, clips, books, announcements). Each is one link to the
 * item's own page, or to the list page when the item has none.
 */

const cardCls = 'group flex h-full flex-col overflow-hidden rounded-lg border border-line bg-surface transition-colors hover:border-line-strong';
const titleCls = 'font-semibold leading-snug tracking-[-0.01em] text-ink group-hover:underline group-hover:decoration-line-strong group-hover:underline-offset-4';
const kickerCls = 'text-xs font-semibold uppercase tracking-[0.1em] text-plum';

/** 16:9 cover image; quiet placeholder when there is none or it fails to load. */
function Cover({ url, width, ratio = 'aspect-video', fit = 'cover' }: { url?: string | null; width: number; ratio?: string; fit?: 'cover' | 'contain' }) {
  const cld = isCloudinaryImage(url);
  const src = cld ? cldUrl(url, { width }) : url || undefined;
  return (
    <div className={cn('relative overflow-hidden bg-subtle', ratio)}>
      {src ? (
        <img
          src={src}
          srcSet={cld ? cldSrcSet(url, width) : undefined}
          sizes={`${width}px`}
          alt=""
          loading="lazy"
          decoding="async"
          className={cn('absolute inset-0 size-full', fit === 'cover' ? 'object-cover' : 'object-contain p-3')}
          onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
        />
      ) : (
        <span className="absolute inset-0 flex items-center justify-center text-sm text-muted">Global Flame Ministry</span>
      )}
    </div>
  );
}

export function BlogCard({ post }: { post: BlogPostResponseDto }) {
  return (
    <Link to={`/blog/${post.slug}`} className={cardCls}>
      <Cover url={post.coverImageUrl} width={480} />
      <div className="flex flex-1 flex-col p-5">
        {!!post.department && <p className={kickerCls}>{post.department}</p>}
        <h3 className={cn(titleCls, 'mt-1.5 text-lg')}>{post.title}</h3>
        {!!post.excerpt && <p className="mt-2 line-clamp-2 text-[0.9375rem] text-body">{post.excerpt}</p>}
        <p className="mt-auto pt-3 text-sm text-muted">
          {post.authorName}
          <span aria-hidden="true"> · </span>
          <time dateTime={post.createdOn}>{formatDate(post.createdOn)}</time>
        </p>
      </div>
    </Link>
  );
}

const clipPath = (c: Pick<HeroSlide, 'slug' | 'hasWriteUp'>) => (c.hasWriteUp && c.slug ? `/clips/${c.slug}` : '/clips');

export function ClipCard({ clip }: { clip: HeroSlide }) {
  const video = clip.mediaType === 'Video';
  const poster = video ? getClipPoster(clip.url) : clip.url;
  return (
    <Link to={clipPath(clip)} className={cardCls}>
      <div className="relative">
        <Cover url={poster} width={480} />
        {!!video && (
          <span className="absolute bottom-3 left-3 inline-flex size-10 items-center justify-center rounded-full bg-night/75 text-white" aria-hidden="true">
            <svg viewBox="0 0 24 24" className="ml-0.5 size-4" fill="currentColor"><path d="M8 5.5v13a.5.5 0 0 0 .77.42l10.2-6.5a.5.5 0 0 0 0-.84L8.77 5.08A.5.5 0 0 0 8 5.5Z" /></svg>
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className={kickerCls}>{clip.label || (video ? 'Clip' : 'Photo')}</p>
        <h3 className={cn(titleCls, 'mt-1.5 text-lg')}>{clip.title || 'Short clip'}</h3>
        {!!clip.subtitle && <p className="mt-2 line-clamp-2 text-[0.9375rem] text-body">{clip.subtitle}</p>}
      </div>
    </Link>
  );
}

export function BookCard({ book }: { book: BookDto }) {
  return (
    <Link to="/books" className={cardCls}>
      <Cover url={book.coverImageUrl} width={400} ratio="aspect-[4/5]" fit="contain" />
      <div className="flex flex-1 flex-col p-5">
        <h3 className={cn(titleCls, 'text-lg')}>{book.title}</h3>
        <p className="mt-1 text-sm text-muted">{book.author}</p>
        {!!book.price && <p className="mt-auto pt-3 font-semibold text-ink tnum">{book.currency} {book.price.toLocaleString()}</p>}
      </div>
    </Link>
  );
}

export function AnnouncementCard({ item }: { item: AnnouncementDto }) {
  return (
    <Link to="/announcements" className={cn(cardCls, 'p-5')}>
      <p className={kickerCls}>{item.category || 'General'}</p>
      <h3 className={cn(titleCls, 'mt-1.5 text-lg')}>{item.title}</h3>
      <p className="mt-2 line-clamp-3 text-[0.9375rem] text-body">{item.content}</p>
      <p className="mt-auto pt-3 text-sm text-muted"><time dateTime={item.createdOn}>{formatDate(item.createdOn)}</time></p>
    </Link>
  );
}

export function PreviewCardSkeleton({ media = true }: { media?: boolean }) {
  return (
    <div className="overflow-hidden rounded-lg border border-line bg-surface">
      {!!media && <Skeleton className="aspect-video w-full rounded-none" />}
      <div className="space-y-2.5 p-5">
        <Skeleton className="h-3 w-1/3" />
        <Skeleton className="h-5 w-4/5" />
        <Skeleton className="h-3.5 w-1/2" />
      </div>
    </div>
  );
}
