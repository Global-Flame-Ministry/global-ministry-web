import axios from 'axios';

/**
 * Access token (memory only) and the one refresh flow shared by the whole app (#10, AUTH-001).
 *
 * A page reload used to fire two refreshes with the same cookie (AuthContext + the axios
 * interceptor); the server saw the second as token theft and ended the session. Now every caller
 * shares a single in-flight refresh.
 */
const BASE_URL = import.meta.env.VITE_API_BASE_URL;

/** Fired when the session can't be renewed; AuthContext signs the user out locally. */
export const AUTH_EXPIRED_EVENT = 'gfm:auth-expired';

let accessToken: string | null = null;
let refreshing: Promise<string | null> | null = null;

export const getAccessToken = () => accessToken;
export const setAccessToken = (token: string | null) => {
  accessToken = token;
};

/** The refresh currently in flight, if any (requests wait for it so they go out with a token). */
export const pendingRefresh = () => refreshing;

/** Renews the access token from the refresh cookie. Concurrent callers share one request. */
export function refreshAccessToken(): Promise<string | null> {
  if (!refreshing) {
    refreshing = axios
      .post<{ data?: { accessToken?: string } | null }>(`${BASE_URL}/api/auth/refresh`, {}, { withCredentials: true })
      .then((res) => {
        const token = res.data?.data?.accessToken ?? null;
        setAccessToken(token);
        return token;
      })
      .catch(() => {
        setAccessToken(null);
        return null;
      })
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
}

export function notifyAuthExpired() {
  setAccessToken(null);
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
}
