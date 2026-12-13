import ResponsiveImage from '../ResponsiveImage';
import type { ResponsiveSource } from '../../assets/optimized/types';
import { cn } from './cn';

type Props = {
  /** responsive('auditorium.jpg'): pass the call with a literal path so `npm run images` finds it. */
  image: ResponsiveSource;
  alt: string;
  /** CSS width it is shown at, so the browser picks the right file. */
  sizes?: string;
  priority?: boolean;
  /** Aspect ratio box, e.g. "aspect-[4/3]". The image covers it. */
  ratio?: string;
  className?: string;
  imgClassName?: string;
  /** Focus point for object-position, e.g. "50% 30%". */
  position?: string;
};

/** A bundled photo (AVIF/WebP srcset, intrinsic size, lazy) in a cropped, rounded frame. */
export function Photo({ image, alt, sizes, priority, ratio = 'aspect-[4/3]', className, imgClassName, position }: Props) {
  return (
    <div className={cn('relative overflow-hidden rounded-lg bg-subtle', ratio, className)}>
      <ResponsiveImage
        image={image}
        alt={alt}
        sizes={sizes}
        priority={priority}
        className={cn('absolute inset-0 size-full object-cover', imgClassName)}
        style={position ? { objectPosition: position } : undefined}
      />
    </div>
  );
}
