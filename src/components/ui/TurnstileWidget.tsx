import { useEffect, useRef, useState } from 'react';
import { TURNSTILE_SITE_KEY, loadTurnstile, registerWidget, setToken, type TurnstileAction } from '../../security/turnstile';

/**
 * The bot check for one form. Usually invisible; shows Cloudflare's box only when it needs a tap.
 * Renders nothing until VITE_TURNSTILE_SITE_KEY is set.
 */
export default function TurnstileWidget({ action, className }: { action: TurnstileAction; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY || !box.current) return;
    let widgetId: string | undefined;
    let cancelled = false;
    let api: Awaited<ReturnType<typeof loadTurnstile>> | undefined;
    const unregister = registerWidget(action, () => { if (widgetId) api?.reset(widgetId); });

    loadTurnstile()
      .then((t) => {
        if (cancelled || !box.current) return;
        api = t;
        widgetId = t.render(box.current, {
          sitekey: TURNSTILE_SITE_KEY,
          action,
          appearance: 'interaction-only',
          size: 'flexible',
          callback: (token: string) => { setFailed(false); setToken(action, token); },
          'expired-callback': () => setToken(action, null),
          'error-callback': () => { setToken(action, null); setFailed(true); },
        });
      })
      .catch(() => setFailed(true));

    return () => {
      cancelled = true;
      unregister();
      if (widgetId) api?.remove(widgetId);
    };
  }, [action]);

  if (!TURNSTILE_SITE_KEY) return null;
  return (
    <div className={className}>
      <div ref={box} />
      {!!failed && (
        <p role="alert" className="mt-2 text-sm text-danger">
          The security check didn’t load. Please check your connection and refresh the page.
        </p>
      )}
    </div>
  );
}
