import { describe, expect, it } from 'vitest';
import { getYouTubeId, isYouTubeShort, youTubeEmbedUrl, youTubeThumbnail } from '../youtube';

describe('youtube helpers', () => {
  it.each([
    ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ['https://youtu.be/dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ['https://www.youtube.com/embed/2Pju0LecOJ0?si=jADu39Z2_noSjE5p', '2Pju0LecOJ0'],
    ['https://www.youtube.com/shorts/dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ['https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ', null],
    ['http://youtu.be/dQw4w9WgXcQ', null],
    ['https://res.cloudinary.com/c/video/upload/v1/clip.mp4', null],
    ['not a url', null],
  ])('getYouTubeId(%s)', (url, id) => expect(getYouTubeId(url)).toBe(id));

  it('builds a privacy-enhanced embed URL', () => {
    expect(youTubeEmbedUrl('https://youtu.be/dQw4w9WgXcQ')).toBe(
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0&modestbranding=1&playsinline=1',
    );
    expect(youTubeEmbedUrl('https://vimeo.com/1')).toBeNull();
  });

  it('detects Shorts and builds thumbnails', () => {
    expect(isYouTubeShort('https://www.youtube.com/shorts/dQw4w9WgXcQ')).toBe(true);
    expect(isYouTubeShort('https://youtu.be/dQw4w9WgXcQ')).toBe(false);
    expect(youTubeThumbnail('https://youtu.be/dQw4w9WgXcQ')).toBe('https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg');
  });
});
