/**
 * SEO-007: ask Cloudinary for the right format, quality and size instead of the original upload.
 * `f_auto` serves AVIF/WebP to browsers that take them, `q_auto` picks a sensible quality, and a
 * width per display size stops phones downloading 4000-px originals. Pure (used at build time too).
 */

export interface CldOptions {
  /** Display width in CSS px (the URL asks for this width; srcset adds 2x). */
  width?: number;
  height?: number;
  /** c_limit (default: never upscale), c_fill (crop to width×height). */
  crop?: 'limit' | 'fill';
  /** Defaults to auto. Share images use jpg (WhatsApp/Facebook don't all take AVIF). */
  format?: 'auto' | 'jpg' | 'webp';
}

const IMAGE_UPLOAD = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.*)$/;
// A first path segment made of transformation params (e.g. "c_fill,w_400" or "f_auto,q_auto").
const KEYS = '(?:a|ac|ar|b|bo|br|c|co|cs|d|dl|dn|dpr|du|e|eo|f|fl|fn|fps|g|h|ki|l|o|p|pg|q|r|so|sp|t|u|vc|vs|w|x|y|z)';
const TRANSFORM_SEGMENT = new RegExp(`^${KEYS}_[^/,]+(?:,${KEYS}_[^/,]+)*$`);

export const isCloudinaryImage = (url?: string | null): url is string => !!url && IMAGE_UPLOAD.test(url);

/** Returns the URL with f_/q_/w_ transforms, or the input unchanged when it isn't a Cloudinary image. */
export function cldUrl(url: string | null | undefined, opts: CldOptions = {}): string | undefined {
  if (!url) return undefined;
  const m = url.match(IMAGE_UPLOAD);
  if (!m) return url;
  const [, base, rest] = m;
  const first = rest.split('/')[0];
  // Respect a transformation the uploader already chose; only add ours when there is none.
  if (TRANSFORM_SEGMENT.test(first)) return url;
  const parts = [`f_${opts.format ?? 'auto'}`, 'q_auto'];
  if (opts.width) parts.push(`w_${Math.round(opts.width)}`);
  if (opts.height) parts.push(`h_${Math.round(opts.height)}`);
  parts.push(`c_${opts.crop ?? 'limit'}`);
  return `${base}${parts.join(',')}/${rest}`;
}

/** srcset with 1x and 2x for a display width (Cloudinary only; undefined otherwise). */
export function cldSrcSet(url: string | null | undefined, width: number, opts: Omit<CldOptions, 'width'> = {}): string | undefined {
  if (!isCloudinaryImage(url)) return undefined;
  const h = opts.height;
  return [1, 2]
    .map((x) => `${cldUrl(url, { ...opts, width: width * x, height: h ? h * x : undefined })} ${width * x}w`)
    .join(', ');
}

/** A 1200×630 JPEG for link previews (WhatsApp, Facebook, X). */
export const shareImage = (url: string | null | undefined): string | undefined =>
  isCloudinaryImage(url) ? cldUrl(url, { width: 1200, height: 630, crop: 'fill', format: 'jpg' }) : url ?? undefined;
