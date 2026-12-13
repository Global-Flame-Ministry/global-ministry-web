import type { ImgHTMLAttributes } from 'react';
import type { ResponsiveSource } from '../assets/optimized/types';

type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'srcSet' | 'width' | 'height'> & {
  image: ResponsiveSource;
  /** Above the fold (hero): load eagerly with high priority. Everything else lazy-loads. */
  priority?: boolean;
  /** CSS width the image is shown at, for the browser to pick a file (default: full viewport). */
  sizes?: string;
};

/**
 * SEO-006: a bundled photo as <picture> with AVIF and WebP srcsets, width/height from the original
 * (no layout shift), lazy unless `priority`. The <picture> uses display: contents, so className and
 * layout apply to the <img> exactly as before; styles are untouched (redesign can restyle freely).
 */
export default function ResponsiveImage({ image, priority = false, sizes = '100vw', alt = '', ...img }: Props) {
  return (
    <picture style={{ display: 'contents' }}>
      <source type="image/avif" srcSet={image.avif} sizes={sizes} />
      <source type="image/webp" srcSet={image.webp} sizes={sizes} />
      <img
        {...img}
        src={image.src}
        alt={alt}
        width={image.width}
        height={image.height}
        loading={priority ? 'eager' : 'lazy'}
        decoding={priority ? 'sync' : 'async'}
        fetchPriority={priority ? 'high' : undefined}
      />
    </picture>
  );
}
