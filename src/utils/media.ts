import { youTubeThumbnail } from './youtube';
import { cloudinaryFrame } from './clipPoster';

/** Poster image for a hero or clip video: YouTube's thumbnail, or the first frame of a Cloudinary video. */
export const getPosterUrl = (url: string): string | undefined =>
  youTubeThumbnail(url) ?? cloudinaryFrame(url, 'so_0,w_1920,ar_16:9,c_fill,q_auto');
