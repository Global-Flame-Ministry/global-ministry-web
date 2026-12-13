/**
 * Derives a lightweight poster frame from the video itself (never a cover
 * image/flyer). Cloudinary videos get an `so_<posterTime>` still-frame
 * transform; other sources have no derivable poster here and return
 * `undefined` (the player falls back to the `#t=<posterTime>` first-frame
 * trick).
 */
import { youTubeThumbnail } from './youtube';

export const getClipPoster = (url: string, posterTime = 1.5): string | undefined => {
  const yt = youTubeThumbnail(url);
  if (yt) return yt;
  if (!/res\.cloudinary\.com\/.+\/video\/upload\//.test(url)) return undefined;
  // The frame must be requested as an image (.jpg); with the video's own extension Cloudinary
  // returns a video, which an <img> or a poster attribute cannot show.
  return url
    .replace(/(res\.cloudinary\.com\/[^/]+\/video\/upload\/)/, `$1so_${posterTime},w_1280,q_auto/`)
    .replace(/\.(mp4|mov|webm|m4v|mkv|avi)(?=$|[?#])/i, '.jpg')
    .replace(/(\/[^/.?#]+)(?=$|[?#])/, '$1.jpg');
};
