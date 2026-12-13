/**
 * After a deploy, a visitor who still has the old page open asks for page code (lazy chunks)
 * that no longer exists. Browsers word that error differently; reloading fetches the new build.
 */
const CHUNK_ERROR = /Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed|Unable to preload CSS|ChunkLoadError/i;

export const isChunkLoadError = (error: unknown): boolean =>
  error instanceof Error && (CHUNK_ERROR.test(error.message) || error.name === 'ChunkLoadError');

const RELOAD_KEY = 'gfm:chunk-reload-at';

/** Reload once to pick up the new build; returns false if we already tried in the last minute. */
export function reloadForNewBuild(storage: Pick<Storage, 'getItem' | 'setItem'> = sessionStorage, reload = () => window.location.reload(), now = Date.now()): boolean {
  const last = Number(storage.getItem(RELOAD_KEY) ?? 0);
  if (now - last < 60_000) return false; // avoid a reload loop if the chunk is really missing
  storage.setItem(RELOAD_KEY, String(now));
  reload();
  return true;
}
