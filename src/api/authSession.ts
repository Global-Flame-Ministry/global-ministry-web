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

/** The profile fields AuthContext keeps for the signed-in user. */
export interface SessionUser {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  userName: string;
  email: string;
  module: string | null;
  roles: string[];
  profilePictureUrl: string | null;
}

/**
 * Page-load restore (#12, AUTH-014): renew the token, then load the user from /api/account/me so
 * roles and names are current (localStorage is only a hint that a session may exist).
 * Returns null when there is no session. If /me fails for another reason (e.g. offline), the
 * stored copy is kept so the user isn't signed out by a network blip.
 */
export async function restoreSession<T extends SessionUser>(
  stored: T,
  fetchProfile: () => Promise<SessionUser | null | undefined>,
): Promise<SessionUser | null> {
  const token = await refreshAccessToken();
  if (!token) return null;
  try {
    const profile = await fetchProfile();
    if (!profile) return stored;
    return {
      id: profile.id,
      firstName: profile.firstName,
      lastName: profile.lastName,
      fullName: profile.fullName,
      userName: profile.userName,
      email: profile.email,
      module: profile.module ?? null,
      roles: profile.roles ?? [],
      profilePictureUrl: profile.profilePictureUrl ?? null,
    };
  } catch (err) {
    const status = (err as { response?: { status?: number } })?.response?.status;
    return status === 401 ? null : stored;
  }
}
