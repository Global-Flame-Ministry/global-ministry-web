import { beforeEach, describe, expect, it } from 'vitest';
import { idempotencyKeyFor, needsIdempotencyKey, resetIdempotencyKeys } from '../idempotency';

beforeEach(() => resetIdempotencyKeys());

describe('idempotency keys', () => {
  it('the same request twice gets the same key (a double tap creates one thing)', () => {
    const body = { fullName: 'Ada', message: 'Pray for me' };
    expect(idempotencyKeyFor('/api/ministry/contacts', body)).toBe(idempotencyKeyFor('/api/ministry/contacts', { ...body }));
  });

  it('a different body or address gets a new key', () => {
    const a = idempotencyKeyFor('/api/ministry/contacts', { message: 'one' });
    expect(idempotencyKeyFor('/api/ministry/contacts', { message: 'two' })).not.toBe(a);
    expect(idempotencyKeyFor('/api/ministry/prayer-requests', { message: 'one' })).not.toBe(a);
  });

  it('after 10 minutes the same request counts as new', () => {
    const t = 1_000_000;
    const a = idempotencyKeyFor('/api/x', { a: 1 }, t);
    expect(idempotencyKeyFor('/api/x', { a: 1 }, t + 9 * 60_000)).toBe(a);
    expect(idempotencyKeyFor('/api/x', { a: 1 }, t + 11 * 60_000)).not.toBe(a);
  });

  it('only plain POSTs take a key: not sign-in, refresh, sign-out, uploads or other methods', () => {
    expect(needsIdempotencyKey('post', '/api/admin/blog', {})).toBe(true);
    expect(needsIdempotencyKey('put', '/api/admin/blog/1', {})).toBe(false);
    expect(needsIdempotencyKey('post', '/api/auth/login', {})).toBe(false);
    expect(needsIdempotencyKey('post', '/api/auth/refresh', undefined)).toBe(false);
    expect(needsIdempotencyKey('post', '/api/admin/media', new FormData())).toBe(false);
  });
});
