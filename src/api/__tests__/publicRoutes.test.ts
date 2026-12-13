import { describe, it, expect, afterEach } from 'vitest';
import type { InternalAxiosRequestConfig, AxiosResponse } from 'axios';
import api from '../axios';
import { eventApi } from '../eventApi';
import { prayerApi } from '../prayerApi';
import { testimonyApi } from '../testimonyApi';
import { bookApi } from '../bookApi';
import { adminApi } from '../adminApi';

/** Group 5 (API-004, API-006, API-007, SEC-010): public calls go to the public kebab-case routes. */

const seen: InternalAxiosRequestConfig[] = [];
api.defaults.adapter = async (config: InternalAxiosRequestConfig): Promise<AxiosResponse> => {
  seen.push(config);
  return { data: { isSuccess: true, data: null }, status: 200, statusText: 'OK', headers: {}, config };
};
afterEach(() => { seen.length = 0; });

describe('public API routes', () => {
  it('the youth reviews page reads the public testimonies list, not the admin one', async () => {
    await testimonyApi.getApproved({ pageSize: 6 });
    expect(seen[0].url).toBe('/api/ministry/testimonies');
  });

  it('testimonies and prayer requests are submitted to the kebab-case routes', async () => {
    await testimonyApi.create({ content: 'Thank you Lord for everything' } as never);
    await prayerApi.create({ name: 'A', email: 'a@example.test', content: 'Pray for me' } as never);
    expect(seen.map(c => c.url)).toEqual(['/api/ministry/testimonies', '/api/ministry/prayer-requests']);
  });

  it('prayer tracking is gone', () => {
    expect('trackByToken' in prayerApi).toBe(false);
  });

  it('eventApi.register is the single registration call and sends a blank phone as null', async () => {
    await eventApi.register(42, { fullName: 'Ada', email: 'ada@example.test', phoneNumber: '  ' });
    expect(seen[0].method).toBe('post');
    expect(seen[0].url).toBe('/api/ministry/events/42/register');
    expect(JSON.parse(seen[0].data as string)).toEqual({ fullName: 'Ada', email: 'ada@example.test', phoneNumber: null });
  });

  it('book admin calls live only in bookApi', () => {
    expect(Object.keys(adminApi).some(k => /book/i.test(k))).toBe(false);
    expect(typeof bookApi.adminGetAll).toBe('function');
  });
});
