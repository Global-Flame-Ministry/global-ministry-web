import { describe, expect, it, vi } from 'vitest';
import { isTurnstileReady, registerWidget, setToken, takeToken, turnstileActionFor } from '../turnstile';

describe('Turnstile bot check', () => {
  it('knows which requests need a check: POSTs to sign-in, sign-up and public forms', () => {
    expect(turnstileActionFor('post', '/api/auth/login')).toBe('login');
    expect(turnstileActionFor('post', '/api/ministry/events/12/register')).toBe('event-registration');
    expect(turnstileActionFor('post', '/api/ministry/testimonies')).toBe('testimony');
    expect(turnstileActionFor('get', '/api/ministry/testimonies')).toBeNull();
    expect(turnstileActionFor('post', '/api/auth/refresh')).toBeNull();
    expect(turnstileActionFor('post', '/api/admin/blog')).toBeNull();
  });

  it('hands out a ready token once and asks the widget for a fresh one', async () => {
    const reset = vi.fn();
    const off = registerWidget(['contact'], reset);
    setToken('contact', 'tok-1');
    expect(await takeToken('contact')).toBe('tok-1');
    expect(reset).toHaveBeenCalledTimes(1);
    expect(await takeToken('contact', 10)).toBeNull(); // used up
    off();
  });

  it('waits for a check that is still running', async () => {
    const off = registerWidget(['prayer'], vi.fn());
    const pending = takeToken('prayer');
    setToken('prayer', 'tok-2');
    expect(await pending).toBe('tok-2');
    off();
  });

  it('returns nothing when the page has no widget for that form', async () => {
    expect(await takeToken('youth-join')).toBeNull();
  });

  it('one check can serve sign-in and its resend link (no second box)', async () => {
    const off = registerWidget(['login', 'resend-confirmation'], vi.fn());
    setToken('login', 'tok-3');
    expect(await takeToken('resend-confirmation')).toBe('tok-3');
    off();
  });

  it('forms are never held back while Turnstile is off (no site key)', () => {
    expect(isTurnstileReady('contact')).toBe(true);
  });
});
