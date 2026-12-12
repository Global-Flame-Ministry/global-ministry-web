import { describe, it, expect, vi } from 'vitest';
import type { InternalAxiosRequestConfig } from 'axios';

vi.mock('../authSession', () => ({
  pendingRefresh: () => null,
  refreshAccessToken: vi.fn(),
  notifyAuthExpired: vi.fn(),
  getAccessToken: () => 'test-token',
  setAccessToken: vi.fn(),
}));

import api from '../axios';

/** Runs a request through the real client (interceptors + transforms) and returns what would be sent. */
async function sent(data: unknown): Promise<InternalAxiosRequestConfig> {
  let captured: InternalAxiosRequestConfig | undefined;
  await api.post('/x', data, {
    adapter: async (config) => {
      captured = config;
      return { data: {}, status: 200, statusText: 'OK', headers: {}, config };
    },
  });
  return captured!;
}

describe('shared API client', () => {
  it('sends FormData as multipart with the file intact (not converted to JSON)', async () => {
    const form = new FormData();
    form.append('file', new Blob([new Uint8Array([0xff, 0xd8, 0xff])], { type: 'image/jpeg' }), 'a.jpg');
    form.append('purpose', 'events');

    const config = await sent(form);

    expect(config.data).toBeInstanceOf(FormData);
    expect((config.data as FormData).get('file')).toBeInstanceOf(Blob);
    expect(String(config.headers.getContentType() ?? '')).not.toContain('application/json');
    expect(config.headers.Authorization).toBe('Bearer test-token');
  });

  it('still sends plain objects as JSON', async () => {
    const config = await sent({ a: 1 });
    expect(config.data).toBe('{"a":1}');
    expect(String(config.headers.getContentType())).toContain('application/json');
  });
});
