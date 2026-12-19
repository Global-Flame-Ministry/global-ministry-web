import { useEffect, useRef, useState } from 'react';
import { cn } from './cn';
import {
  TURNSTILE_SITE_KEY, loadTurnstile, preloadTurnstile, registerWidget, setToken,
  type TurnstileAction,
} from '../../security/turnstile';

// The script starts downloading as soon as a page with a form loads, not when the form appears.
preloadTurnstile();

/**
 * Cloudflare's "Verify you are human" box for one form. Shown straight away (most people see it
 * tick by itself within a second or two); the form's submit button waits for it (see
 * useTurnstileReady). `action` may list several requests sent from the same form.
 * Renders nothing until VITE_TURNSTILE_SITE_KEY is set.
 */
export default function TurnstileWidget({ action, className }: { action: TurnstileAction | TurnstileAction[]; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const actions = Array.isArray(action) ? action : [action];
  const key = actions.join(',');

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY || !box.current) return;
    const list = key.split(',') as TurnstileAction[];
    let widgetId: string | undefined;
    let cancelled = false;
    let api: Awaited<ReturnType<typeof loadTurnstile>> | undefined;
    const unregister = registerWidget(list, () => { if (widgetId) api?.reset(widgetId); });
    const set = (t: string | null) => list.forEach((a) => setToken(a, t));

    loadTurnstile()
      .then((t) => {
        if (cancelled || !box.current) return;
        api = t;
        // Full-width bar, the same width as the inputs. Cloudflare's bar can't be narrower than
        // 300 px, so only forms narrower than that (320 px phones) get its compact box instead.
        const narrow = box.current.clientWidth < 300;
        widgetId = t.render(box.current, {
          sitekey: TURNSTILE_SITE_KEY,
          action: list[0],
          appearance: 'always',
          size: narrow ? 'compact' : 'flexible',
          theme: 'light',
          callback: (token: string) => { setFailed(false); set(token); },
          'expired-callback': () => set(null),
          'error-callback': () => { set(null); setFailed(true); },
        });
      })
      .catch(() => setFailed(true));

    return () => {
      cancelled = true;
      unregister();
      if (widgetId) api?.remove(widgetId);
    };
  }, [key]);

  if (!TURNSTILE_SITE_KEY) return null;
  return (
    <div className={cn('block w-full min-w-0', className)}>
      {/* Space kept for Cloudflare's box so the form doesn't jump when it appears. */}
      <div ref={box} className="turnstile-box block min-h-[65px] w-full" />
      {!!failed && (
        <p role="alert" className="mt-2 text-sm text-danger">
          The security check didn’t load. Please check your connection and refresh the page.
        </p>
      )}
    </div>
  );
}
