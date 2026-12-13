import { youTubeThumbnail } from './youtube';

/**
 * Poster image for a hero or clip video: YouTube's own thumbnail, or a frame from a
 * Cloudinary video (so_0). Moved out of HeroCarousel.tsx so that file only exports components.
 */
export const getPosterUrl = (url: string): string | undefined => {
  const yt = youTubeThumbnail(url);
  if (yt) return yt;
  if (!/res\.cloudinary\.com\/.+\/video\/upload\//.test(url)) return undefined;
  return url.replace(
    /(res\.cloudinary\.com\/[^/]+\/video\/upload\/)/,
    '$1so_0,w_1920,ar_16:9,c_fill,q_auto/'
  );
};
