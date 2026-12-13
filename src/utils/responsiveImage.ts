import { OPTIMIZED } from '../assets/optimized';
import type { ResponsiveSource } from '../assets/optimized/types';

/**
 * SEO-006: a bundled photo by its path under src/assets (e.g. 'images/zoom.jpg') as AVIF/WebP
 * srcsets plus its intrinsic size. The originals are not imported, so they stay out of the bundle.
 * scripts/optimize-images.mjs finds these calls and generates the files.
 */
export function responsive(path: string): ResponsiveSource {
  const img = OPTIMIZED[path];
  if (!img) throw new Error(`No optimized image for "${path}". Run: npm run images`);
  return img;
}
