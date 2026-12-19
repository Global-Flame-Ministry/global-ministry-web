/**
 * Idempotency keys for POST requests. The API (endpoints marked [Idempotent]) runs a POST once
 * per key and replays its first answer to repeats, so a double tap or a retry on a bad connection
 * never creates the same prayer request, registration, post or email twice.
 *
 * The same request (method, address and body) gets the same key for 10 minutes; anything different
 * gets a new one. After 10 minutes an identical request counts as new on purpose (someone sending
 * the same message again later).
 */
const REUSE_MS = 10 * 60 * 1000;
const MAX_ENTRIES = 50;
const recent = new Map<string, { key: string; at: number }>();

/** FNV-1a, 53-bit: a short fingerprint of the request, only used as a map key here. */
function fingerprint(text: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193);
    h2 = Math.imul(h2 ^ c, 0x5bd1e995);
  }
  return `${(h1 >>> 0).toString(36)}${(h2 >>> 0).toString(36)}${text.length.toString(36)}`;
}

function newKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`;
}

/** Sign-in, refresh, sign-out and uploads don't take a key. */
export function needsIdempotencyKey(method: string | undefined, url: string | undefined, data: unknown): boolean {
  if ((method ?? 'get').toLowerCase() !== 'post') return false;
  if (typeof FormData !== 'undefined' && data instanceof FormData) return false;
  return !/\/auth\/(login|refresh|logout)\b/.test(url ?? '');
}

export function idempotencyKeyFor(url: string | undefined, data: unknown, now = Date.now()): string {
  const body = typeof data === 'string' ? data : JSON.stringify(data ?? null);
  const id = fingerprint(`POST ${url ?? ''}\n${body}`);
  const hit = recent.get(id);
  if (hit && now - hit.at < REUSE_MS) return hit.key;

  if (recent.size >= MAX_ENTRIES) {
    for (const [k, v] of recent) if (now - v.at >= REUSE_MS) recent.delete(k);
    if (recent.size >= MAX_ENTRIES) recent.delete(recent.keys().next().value as string);
  }
  const key = newKey();
  recent.set(id, { key, at: now });
  return key;
}

/** For tests. */
export function resetIdempotencyKeys() {
  recent.clear();
}
