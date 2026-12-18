/**
 * Poster frames taken from the video itself (never a cover image or flyer). Cloudinary videos get
 * a still-frame transform; YouTube links use YouTube's thumbnail; other hosts have none.
 */
import { youTubeThumbnail } from './youtube';

const CLD_VIDEO = /(res\.cloudinary\.com\/[^/]+\/video\/upload\/)/;

/**
 * A still frame of a Cloudinary video as a JPEG. The extension must change to .jpg: with the
 * video's own extension Cloudinary returns a video, which an <img> or poster attribute can't show.
 */
export function cloudinaryFrame(url: string, transform: string): string | undefined {
  if (!CLD_VIDEO.test(url)) return undefined;
  return url
    .replace(CLD_VIDEO, `$1${transform}/`)
    .replace(/\.(mp4|mov|webm|m4v|mkv|avi)(?=$|[?#])/i, '.jpg')
    .replace(/(\/[^/.?#]+)(?=$|[?#])/, '$1.jpg');
}

export const getClipPoster = (url: string, posterTime = 1.5): string | undefined =>
  youTubeThumbnail(url) ?? cloudinaryFrame(url, `so_${posterTime},w_1280,q_auto`);
