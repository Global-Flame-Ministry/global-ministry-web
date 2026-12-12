import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import axios, { AxiosError, type InternalAxiosRequestConfig, type AxiosResponse } from 'axios';
import api from '../axios';
import { refreshAccessToken, restoreSession, setAccessToken, AUTH_EXPIRED_EVENT } from '../authSession';

/** #10 (AUTH-001): one refresh for everybody; a failed refresh never forces a redirect. */

const ok = (config: InternalAxiosRequestConfig, data: unknown = {}): AxiosResponse =>
  ({ data, status: 200, statusText: 'OK', headers: {}, config });

/** Adapter that answers 401 unless the request carries `Bearer new`. */
const tokenGatedAdapter = vi.fn(async (config: InternalAxiosRequestConfig) => {
  if (config.headers.Authorization === 'Bearer new') return ok(config, { ok: true });
  const res = { data: {}, status: 401, statusText: 'Unauthorized', headers: {}, config } as AxiosResponse;
  throw new AxiosError('401', 'ERR_BAD_REQUEST', config, null, res);
});

let win: EventTarget & { location: { href: string } };

beforeEach(() => {
  win = Object.assign(new EventTarget(), { location: { href: 'https://site.test/sermons' } });
  vi.stubGlobal('window', win);
  setAccessToken('old');
  tokenGatedAdapter.mockClear();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('refreshAccessToken', () => {
  it('shares one request between simultaneous callers', async () => {
    const post = vi.spyOn(axios, 'post').mockResolvedValue({ data: { data: { accessToken: 'new' } } });

    const tokens = await Promise.all([refreshAccessToken(), refreshAccessToken(), refreshAccessToken()]);

    expect(post).toHaveBeenCalledTimes(1);
    expect(tokens).toEqual(['new', 'new', 'new']);
  });

  it('returns null (no throw) when the session cannot be renewed', async () => {
    vi.spyOn(axios, 'post').mockRejectedValue(new Error('401'));
    expect(await refreshAccessToken()).toBeNull();
  });
});

describe('API client on 401', () => {
  it('refreshes once for several failing requests and retries them all', async () => {
    const post = vi.spyOn(axios, 'post').mockResolvedValue({ data: { data: { accessToken: 'new' } } });

    const results = await Promise.all(
      ['/a', '/b', '/c'].map((url) => api.get(url, { adapter: tokenGatedAdapter })),
    );

    expect(post).toHaveBeenCalledTimes(1);
    expect(results.every((r) => (r.data as { ok: boolean }).ok)).toBe(true);
  });

  it('waits for a refresh already in flight instead of sending without a token', async () => {
    let finish!: (v: unknown) => void;
    vi.spyOn(axios, 'post').mockReturnValue(new Promise((r) => { finish = r; }) as never);
    setAccessToken(null);

    const restoring = refreshAccessToken();          // page-load restore has started
    const request = api.get('/me', { adapter: tokenGatedAdapter });
    finish({ data: { data: { accessToken: 'new' } } });
    await restoring;

    expect(((await request).data as { ok: boolean }).ok).toBe(true);
    expect(tokenGatedAdapter).toHaveBeenCalledTimes(1); // went out once, already with the token
  });

  it('signs out locally without redirecting when the refresh fails', async () => {
    vi.spyOn(axios, 'post').mockRejectedValue(new Error('401'));
    const expired = vi.fn();
    win.addEventListener(AUTH_EXPIRED_EVENT, expired);

    await expect(api.get('/protected', { adapter: tokenGatedAdapter })).rejects.toMatchObject({ response: { status: 401 } });

    expect(expired).toHaveBeenCalledTimes(1);
    expect(win.location.href).toBe('https://site.test/sermons'); // guest stays on the public page
  });
});

describe('restoreSession (#12)', () => {
  const stored = {
    id: '1', firstName: 'Old', lastName: 'Name', fullName: 'Old Name', userName: 'u', email: 'a@b.c',
    module: null, roles: ['Member'], profilePictureUrl: null,
  };

  it('uses the profile from /me, not the stored copy', async () => {
    vi.spyOn(axios, 'post').mockResolvedValue({ data: { data: { accessToken: 'new' } } });
    const fresh = await restoreSession(stored, async () => ({ ...stored, firstName: 'New', roles: ['Member', 'Admin'] }));
    expect(fresh?.firstName).toBe('New');
    expect(fresh?.roles).toContain('Admin');
  });

  it('returns null when the session cannot be renewed', async () => {
    vi.spyOn(axios, 'post').mockRejectedValue(new Error('401'));
    const fetchProfile = vi.fn();
    expect(await restoreSession(stored, fetchProfile)).toBeNull();
    expect(fetchProfile).not.toHaveBeenCalled();
  });

  it('keeps the stored user if /me fails for a network reason, but not on 401', async () => {
    vi.spyOn(axios, 'post').mockResolvedValue({ data: { data: { accessToken: 'new' } } });
    expect(await restoreSession(stored, async () => { throw new Error('Network Error'); })).toEqual(stored);
    expect(await restoreSession(stored, async () => { throw { response: { status: 401 } }; })).toBeNull();
  });
});
