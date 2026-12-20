/**
 * The one way to turn a failed API call into a message for the user (#9, API-001/002).
 *
 * The API returns RFC 7807 ProblemDetails for every error:
 *   { status, title, detail, message, errors?: { field: string[] }, code?, traceId }
 * Older responses may only have `message`, or a plain string body.
 */
export interface ApiProblem {
  status?: number;
  title?: string;
  detail?: string;
  message?: string;
  code?: string;
  errors?: Record<string, string[] | string> | string[] | string;
}

interface ErrorLike {
  message?: string;
  response?: { status?: number; data?: unknown };
}

function firstFieldError(errors: ApiProblem['errors']): string | undefined {
  if (!errors) return undefined;
  if (typeof errors === 'string') return errors;
  const values = Array.isArray(errors) ? errors : Object.values(errors).flat();
  return values.find((v): v is string => typeof v === 'string' && v.trim().length > 0);
}

/** The ProblemDetails body of a failed request, if there is one. */
export function getApiProblem(err: unknown): ApiProblem | undefined {
  const data = (err as ErrorLike | undefined)?.response?.data;
  if (data && typeof data === 'object') return data as ApiProblem;
  if (typeof data === 'string' && data.trim()) return { message: data };
  return undefined;
}

/** Machine-readable error code from the API (e.g. "email_not_confirmed"), if any. */
export function getErrorCode(err: unknown): string | undefined {
  return getApiProblem(err)?.code;
}

export function getErrorMessage(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  const e = err as ErrorLike | undefined;
  const problem = getApiProblem(err);
  if (problem) {
    const text = problem.message || problem.detail || firstFieldError(problem.errors) || problem.title;
    if (text) return text;
  }
  if (e?.response?.status === 429) return 'Too many attempts. Please wait a moment and try again.';
  if (e?.response?.status === 403) return 'Only the main admin can do this.';
  if (e && !e.response && e.message === 'Network Error') return 'Cannot reach the server. Check your connection and try again.';
  return fallback;
}
