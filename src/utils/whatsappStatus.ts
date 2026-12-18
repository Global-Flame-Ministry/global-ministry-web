/**
 * "Post to WhatsApp Status" for short clips.
 *
 * The web cannot open WhatsApp Status directly. What works on phones is the system share sheet with
 * a file: the visitor picks WhatsApp, then "My status", and the clip is posted with the caption
 * (which carries the link back to the website). So we fetch a status-sized copy of the clip
 * (Cloudinary: first 60 seconds, 720 px wide, H.264 MP4) or, failing that, its poster frame.
 * Browsers that can't share files (most desktops) get the caption copied instead.
 */

const CLD_VIDEO = /(res\.cloudinary\.com\/[^/]+\/video\/upload\/)/;

/** A WhatsApp-Status-friendly MP4 of a Cloudinary video (undefined for other hosts). */
export function statusVideoUrl(url: string): string | undefined {
  if (!CLD_VIDEO.test(url)) return undefined;
  return url
    .replace(CLD_VIDEO, '$1eo_60,w_720,c_limit,q_auto:eco,vc_h264,f_mp4/')
    .replace(/\.(mov|webm|m4v|mkv|avi)(?=$|[?#])/i, '.mp4');
}

export const statusCaption = (title: string, link: string) => `${title}\n\nWatch it on the Global Flame Ministry website: ${link}`;

async function fetchFile(url: string, name: string, type: string, timeoutMs: number): Promise<File | null> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) return null;
    const blob = await res.blob();
    return new File([blob], name, { type: blob.type || type });
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

/** The file to post: the clip itself, else its poster frame. Null when neither can be shared. */
export async function prepareStatusFile(videoUrl: string | undefined, posterUrl: string | undefined): Promise<File | null> {
  if (typeof navigator === 'undefined' || typeof navigator.canShare !== 'function') return null;
  const video = videoUrl ? statusVideoUrl(videoUrl) : undefined;
  if (video) {
    const f = await fetchFile(video, 'global-flame-clip.mp4', 'video/mp4', 25_000);
    if (f && navigator.canShare({ files: [f] })) return f;
  }
  if (posterUrl) {
    const f = await fetchFile(posterUrl, 'global-flame-clip.jpg', 'image/jpeg', 10_000);
    if (f && navigator.canShare({ files: [f] })) return f;
  }
  return null;
}
