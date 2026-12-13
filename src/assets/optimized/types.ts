/** A bundled photo in AVIF and WebP at several widths (see scripts/optimize-images.mjs). */
export interface ResponsiveSource {
  /** Intrinsic size of the original, for width/height attributes (no layout shift). */
  width: number;
  height: number;
  /** srcset strings. */
  avif: string;
  webp: string;
  /** WebP fallback for <img src> (~800 px). */
  src: string;
  /** Largest WebP, for CSS backgrounds. */
  large: string;
}
