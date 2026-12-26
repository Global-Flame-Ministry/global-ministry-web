/** Tokens are 43 URL-safe characters; anything else can't be a link we sent. */
export const readToken = (params: URLSearchParams) => {
  const t = (params.get('token') ?? '').trim();
  return /^[A-Za-z0-9_-]{43}$/.test(t) ? t : '';
};
