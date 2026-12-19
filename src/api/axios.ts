import axios, {
  type InternalAxiosRequestConfig,
  type AxiosResponse,
  type AxiosError
} from 'axios';
import { getAccessToken, pendingRefresh, refreshAccessToken, notifyAuthExpired } from './authSession';
import { idempotencyKeyFor, needsIdempotencyKey } from './idempotency';
import { TURNSTILE_HEADER, TURNSTILE_SITE_KEY, takeToken, turnstileActionFor } from '../security/turnstile';

const BASE_URL = import.meta.env.VITE_API_BASE_URL;

const api = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json'
  },
});

api.interceptors.request.use(async (config) => {
  // While the session is being restored (page load) or renewed, wait so the request carries a token.
  const inFlight = pendingRefresh();
  if (inFlight && !config.url?.includes('/auth/')) await inFlight;
  // File uploads: with the JSON default above, axios would turn FormData into a JSON
  // string and drop the file. Clearing the header lets the browser send
  // multipart/form-data with the correct boundary.
  if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
    config.headers.setContentType(false);
  }
  // Same request twice (double tap, retry): same key, so the API creates it only once.
  if (needsIdempotencyKey(config.method, config.url, config.data) && !config.headers.has('Idempotency-Key')) {
    config.headers.set('Idempotency-Key', idempotencyKeyFor(config.url, config.data));
  }
  // Bot check on sign-in, sign-up and public forms: this form's Turnstile token, used once.
  const check = TURNSTILE_SITE_KEY ? turnstileActionFor(config.method, config.url) : null;
  if (check && !config.headers.has(TURNSTILE_HEADER)) {
    const bot = await takeToken(check);
    if (bot) config.headers.set(TURNSTILE_HEADER, bot);
  }
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res: AxiosResponse) => {
    if (res.status === 204) return res;
    return res;
  },
  async (error: AxiosError) => {
    const original = error.config as InternalAxiosRequestConfig & {
      _retry?: boolean;
    };

    const isAuthEndpoint =
      original.url?.includes('/auth/login') ||
      original.url?.includes('/auth/refresh') ||
      original.url?.includes('/auth/logout');
    if (isAuthEndpoint) return Promise.reject(error);

    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      const token = await refreshAccessToken();
      if (token) {
        original.headers.Authorization = `Bearer ${token}`;
        return api(original);
      }
      // Session can't be renewed: sign out locally. No forced redirect here, so guests on
      // public pages stay put; protected routes send the user to /login themselves.
      notifyAuthExpired();
    }

    return Promise.reject(error);
  }
);

export default api;
