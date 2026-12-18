import { describe, expect, it } from 'vitest';
import { getClipPoster } from '../clipPoster';

describe('getClipPoster', () => {
  const base = 'https://res.cloudinary.com/demo/video/upload/v17/abc';

  it('asks Cloudinary for a still frame as a JPEG, not the video', () => {
    expect(getClipPoster(`${base}.mp4`)).toBe('https://res.cloudinary.com/demo/video/upload/so_1.5,w_1280,q_auto/v17/abc.jpg');
    expect(getClipPoster(`${base}.MOV`, 3)).toBe('https://res.cloudinary.com/demo/video/upload/so_3,w_1280,q_auto/v17/abc.jpg');
  });

  it('adds .jpg when the video URL has no extension', () => {
    expect(getClipPoster(base)).toBe('https://res.cloudinary.com/demo/video/upload/so_1.5,w_1280,q_auto/v17/abc.jpg');
  });

  it('uses the YouTube thumbnail for YouTube links and nothing for other hosts', () => {
    expect(getClipPoster('https://youtu.be/dQw4w9WgXcQ')).toMatch(/i\.ytimg\.com\/vi\/dQw4w9WgXcQ\//);
    expect(getClipPoster('https://example.com/a.mp4')).toBeUndefined();
  });
});

describe('getPosterUrl (hero and clip lists)', async () => {
  const { getPosterUrl } = await import('../media');
  it('returns a JPEG first frame for Cloudinary videos', () => {
    expect(getPosterUrl('https://res.cloudinary.com/demo/video/upload/v1/x.mp4')).toBe('https://res.cloudinary.com/demo/video/upload/so_0,w_1920,ar_16:9,c_fill,q_auto/v1/x.jpg');
  });
});
