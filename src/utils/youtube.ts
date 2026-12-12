// YouTube helpers. The API accepts only youtube.com / youtu.be links for videos (SEC-003).

const ID = /^[A-Za-z0-9_-]{11}$/;
const HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtube-nocookie.com', 'www.youtube-nocookie.com', 'youtu.be']);

export const getYouTubeId = (url?: string | null): string | null => {
  if (!url) return null;
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' || !HOSTS.has(u.hostname)) return null;
  const parts = u.pathname.split('/').filter(Boolean);
  let id: string | null | undefined;
  if (u.hostname === 'youtu.be') id = parts.length === 1 ? parts[0] : null;
  else if (parts.length === 1 && parts[0] === 'watch') id = u.searchParams.get('v');
  else if (parts.length === 2 && ['embed', 'shorts', 'live'].includes(parts[0])) id = parts[1];
  return id && ID.test(id) ? id : null;
};

export const isYouTubeUrl = (url?: string | null): boolean => getYouTubeId(url) !== null;

export const isYouTubeShort = (url?: string | null): boolean => {
  try {
    return isYouTubeUrl(url) && new URL(url!).pathname.startsWith('/shorts/');
  } catch {
    return false;
  }
};

/** Privacy-enhanced embed URL, or null when the link is not a YouTube video. */
export const youTubeEmbedUrl = (url?: string | null, autoPlay = false): string | null => {
  const id = getYouTubeId(url);
  if (!id) return null;
  const params = new URLSearchParams({ rel: '0', modestbranding: '1', playsinline: '1' });
  if (autoPlay) {
    params.set('autoplay', '1');
    params.set('mute', '1');
  }
  return `https://www.youtube-nocookie.com/embed/${id}?${params}`;
};

export const youTubeThumbnail = (url?: string | null): string | undefined => {
  const id = getYouTubeId(url);
  return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : undefined;
};
