import { useSyncExternalStore } from 'react';
import { isTurnstileReady, subscribeTurnstile, type TurnstileAction } from './turnstile';

/** True once this form's bot check has passed (always true when Turnstile is off). */
export function useTurnstileReady(action: TurnstileAction) {
  return useSyncExternalStore(
    (cb) => subscribeTurnstile(action, cb),
    () => isTurnstileReady(action),
    () => true,
  );
}
