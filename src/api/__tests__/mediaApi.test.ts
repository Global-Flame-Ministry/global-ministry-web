import { beforeEach, describe, expect, it, vi } from 'vitest';

const apiPost = vi.fn();
const axiosPost = vi.fn();

vi.mock('../axios', () => ({ default: { post: (...args: unknown[]) => apiPost(...args) } }));
vi.mock('axios', () => ({ default: { post: (...args: unknown[]) => axiosPost(...args) } }));

const { mediaApi } = await import('../mediaApi');

const signature = {
  signature: 'abc123',
  timestamp: '1700000000',
  cloudName: 'demo-cloud',
  apiKey: 'public-key',
  folder: 'gfm/profiles',
  allowedFormats: 'jpg,jpeg,png,webp',
  maxBytes: 10 * 1024 * 1024,
};

describe('mediaApi.uploadFile (SEC-003)', () => {
  beforeEach(() => {
    apiPost.mockReset();
    axiosPost.mockReset();
    apiPost.mockResolvedValue({ data: { isSuccess: true, data: signature } });
    axiosPost.mockResolvedValue({
      data: { secure_url: 'https://res.cloudinary.com/demo-cloud/image/upload/x.jpg', public_id: 'gfm/profiles/x' },
    });
  });

  it('asks the API to sign for the given purpose only', async () => {
    await mediaApi.uploadFile(new File(['x'], 'me.png', { type: 'image/png' }), 'profile');
    expect(apiPost).toHaveBeenCalledWith('/api/media/sign-upload', { purpose: 'profile' });
  });

  it('sends exactly the signed fields to Cloudinary and no upload preset', async () => {
    await mediaApi.uploadFile(new File(['x'], 'me.png', { type: 'image/png' }), 'profile');

    const [url, body] = axiosPost.mock.calls[0] as [string, FormData];
    expect(url).toBe('https://api.cloudinary.com/v1_1/demo-cloud/auto/upload');
    expect(body.get('api_key')).toBe('public-key');
    expect(body.get('timestamp')).toBe('1700000000');
    expect(body.get('signature')).toBe('abc123');
    expect(body.get('folder')).toBe('gfm/profiles');
    expect(body.get('allowed_formats')).toBe('jpg,jpeg,png,webp');
    expect(body.has('upload_preset')).toBe(false);
    expect(body.has('public_id')).toBe(false);
  });

  it('maps the Cloudinary response to the app result', async () => {
    const res = await mediaApi.uploadFile(new File(['x'], 'me.png', { type: 'image/png' }), 'profile');
    expect(res.data.data?.url).toBe('https://res.cloudinary.com/demo-cloud/image/upload/x.jpg');
    expect(res.data.data?.publicId).toBe('gfm/profiles/x');
  });

  it('rejects files larger than the server limit before uploading', async () => {
    apiPost.mockResolvedValue({ data: { isSuccess: true, data: { ...signature, maxBytes: 4 } } });
    await expect(
      mediaApi.uploadFile(new File(['too big'], 'me.png', { type: 'image/png' }), 'profile'),
    ).rejects.toThrow(/too large/);
    expect(axiosPost).not.toHaveBeenCalled();
  });

  it('fails clearly when the API returns no signature', async () => {
    apiPost.mockResolvedValue({ data: { isSuccess: true, data: null } });
    await expect(
      mediaApi.uploadFile(new File(['x'], 'me.png', { type: 'image/png' }), 'profile'),
    ).rejects.toThrow(/not configured/);
  });
});
