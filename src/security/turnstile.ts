/**
 * Cloudflare Turnstile, the bot check on sign-in, sign-up and public forms.
 *
 * Each protected form shows a <TurnstileWidget action="…" />. Most people never see anything:
 * the widget runs in the background and only asks for a tap when Cloudflare is unsure. When the
 * form is sent, the axios client asks this store for that form's token (waiting a moment if the
 * check is still running), sends it as X-Turnstile-Token, and the widget fetches a fresh one,
 * because each token works once.
 *
 * Off until VITE_TURNSTILE_SITE_KEY is set: no script loads and forms are sent as before.
 */
export const TURNSTILE_SITE_KEY = ((import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined) ?? '').trim();
export const TURNSTILE_HEADER = 'X-Turnstile-Token';
const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

export type TurnstileAction =
  | 'login' | 'register' | 'forgot-password' | 'resend-confirmation'
  | 'contact' | 'prayer' | 'testimony' | 'counselling' | 'event-registration' | 'youth-join';

const ROUTES: Array<[RegExp, TurnstileAction]> = [
  [/\/api\/auth\/login$/, 'login'],
  [/\/api\/auth\/register$/, 'register'],
  [/\/api\/auth\/forgot-password$/, 'forgot-password'],
  [/\/api\/auth\/resend-confirmation$/, 'resend-confirmation'],
  [/\/api\/ministry\/contacts$/, 'contact'],
  [/\/api\/ministry\/prayer-requests$/, 'prayer'],
  [/\/api\/ministry\/testimonies$/, 'testimony'],
  [/\/api\/ministry\/counselling$/, 'counselling'],
  [/\/api\/ministry\/events\/\d+\/register$/, 'event-registration'],
  [/\/api\/youth\/join$/, 'youth-join'],
];

/** Which bot check a request needs, if any (POSTs to the protected endpoints only). */
export function turnstileActionFor(method: string | undefined, url: string | undefined): TurnstileAction | null {
  if ((method ?? 'get').toLowerCase() !== 'post' || !url) return null;
  const path = url.split('?')[0];
  return ROUTES.find(([re]) => re.test(path))?.[1] ?? null;
}

type Entry = { token: string | null; waiters: Array<(t: string | null) => void>; reset: () => void };
const entries = new Map<TurnstileAction, Entry>();

/** Called by the widget. Returns an unregister function. */
export function registerWidget(action: TurnstileAction, reset: () => void) {
  const entry: Entry = { token: null, waiters: [], reset };
  entries.set(action, entry);
  return () => {
    if (entries.get(action) === entry) entries.delete(action);
    entry.waiters.splice(0).forEach((w) => w(null));
  };
}

export function setToken(action: TurnstileAction, token: string | null) {
  const entry = entries.get(action);
  if (!entry) return;
  if (token && entry.waiters.length) {
    entry.waiters.shift()!(token); // used straight away
    entry.reset();
    return;
  }
  entry.token = token;
}

/**
 * The form's token, used once. Waits up to `timeoutMs` while the check finishes; null when the
 * page has no widget for this form or the check didn't finish (the API then explains).
 */
export function takeToken(action: TurnstileAction, timeoutMs = 15_000): Promise<string | null> {
  const entry = entries.get(action);
  if (!entry) return Promise.resolve(null);
  if (entry.token) {
    const t = entry.token;
    entry.token = null;
    entry.reset();
    return Promise.resolve(t);
  }
  return new Promise((resolve) => {
    const done = (t: string | null) => { clearTimeout(timer); resolve(t); };
    const timer = setTimeout(() => {
      entry.waiters = entry.waiters.filter((w) => w !== done);
      resolve(null);
    }, timeoutMs);
    entry.waiters.push(done);
  });
}

type TurnstileApi = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  reset: (id?: string) => void;
  remove: (id?: string) => void;
};
declare global {
  interface Window { turnstile?: TurnstileApi }
}

let loading: Promise<TurnstileApi> | null = null;

export function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  loading ??= new Promise<TurnstileApi>((resolve, reject) => {
    const s = document.createElement('script');
    s.src = SCRIPT_URL;
    s.async = true;
    s.defer = true;
    s.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error('Turnstile did not load')));
    s.onerror = () => { loading = null; reject(new Error('Turnstile did not load')); };
    document.head.appendChild(s);
  });
  return loading;
}
