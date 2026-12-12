import { describe, it, expect } from 'vitest';
import { getErrorMessage, getErrorCode } from '../apiError';

const fail = (data: unknown, status = 400) => ({ response: { status, data } });

describe('getErrorMessage', () => {
  it('uses the ProblemDetails message', () => {
    expect(getErrorMessage(fail({ status: 401, title: 'Unauthorized', detail: 'Invalid email or password.', message: 'Invalid email or password.' }, 401)))
      .toBe('Invalid email or password.');
  });

  it('falls back to detail, then the first field error, then title', () => {
    expect(getErrorMessage(fail({ detail: 'Detail text' }))).toBe('Detail text');
    expect(getErrorMessage(fail({ title: 'Bad', errors: { Email: ['Email is required.'] } }))).toBe('Email is required.');
    expect(getErrorMessage(fail({ title: 'Bad Request' }))).toBe('Bad Request');
  });

  it('never shows [object Object] for validation errors', () => {
    expect(getErrorMessage(fail({ errors: { Password: ['Too short', 'Needs a digit'] } }))).toBe('Too short');
  });

  it('handles plain-string bodies, rate limits, network errors and unknowns', () => {
    expect(getErrorMessage(fail('Plain text error'))).toBe('Plain text error');
    expect(getErrorMessage({ response: { status: 429, data: '' } })).toMatch(/Too many attempts/);
    expect(getErrorMessage({ message: 'Network Error' })).toMatch(/Cannot reach the server/);
    expect(getErrorMessage(new Error('x'), 'Fallback')).toBe('Fallback');
    expect(getErrorMessage(undefined, 'Fallback')).toBe('Fallback');
  });

  it('reads the error code', () => {
    expect(getErrorCode(fail({ code: 'email_not_confirmed' }, 403))).toBe('email_not_confirmed');
    expect(getErrorCode(fail({}))).toBeUndefined();
  });
});
