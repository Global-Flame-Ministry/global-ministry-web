import { beforeEach, describe, expect, it, vi } from 'vitest';

const apiPost = vi.fn();
const axiosPost = vi.fn();

vi.mock('../axios', () => ({ default: { post: (...args: unknown[]) => apiPost(...args) } }));
// If anything still tried to call Cloudinary directly it would go through bare axios.
vi.mock('axios', () => ({ default: { post: (...args: unknown[]) => axiosPost(...args) } }));

const { mediaApi } = await import('../mediaApi');

const png = () => new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], 'x.png', { type: 'image/png' });

describe('mediaApi (SEC-003: all uploads go through our API)', () => {
  beforeEach(() => {
    apiPost.mockReset();
    axiosPost.mockReset();
    apiPost.mockResolvedValue({ data: { isSuccess: true, data: { url: 'https://res.cloudinary.com/c/image/upload/v1/gfm/events/a.webp' } } });
  });

  it('admin uploads post the file and purpose to /api/admin/media only', async () => {
    const file = png();
    await mediaApi.uploadFile(file, 'events');

    expect(apiPost).toHaveBeenCalledTimes(1);
    const [url, body] = apiPost.mock.calls[0] as [string, FormData];
    expect(url).toBe('/api/admin/media');
    expect(body.get('file')).toBe(file);
    expect(body.get('purpose')).toBe('events');
    expect([...body.keys()].sort()).toEqual(['file', 'purpose']);
    expect(axiosPost).not.toHaveBeenCalled();
  });

  it('reports upload progress', async () => {
    const onProgress = vi.fn();
    await mediaApi.uploadFile(png(), 'sermons', onProgress);
    const config = apiPost.mock.calls[0][2] as { onUploadProgress: (e: { loaded: number; total?: number }) => void };
    config.onUploadProgress({ loaded: 50, total: 200 });
    expect(onProgress).toHaveBeenCalledWith(25);
  });

  it('profile pictures go to the member endpoint with no URL or folder', async () => {
    await mediaApi.uploadProfilePicture(png());
    const [url, body] = apiPost.mock.calls[0] as [string, FormData];
    expect(url).toBe('/api/account/me/profile-picture');
    expect([...body.keys()]).toEqual(['file']);
  });

  it('prayer attachments go to the member endpoint', async () => {
    await mediaApi.uploadPrayerAttachment(new File(['%PDF-1.4'], 'a.pdf', { type: 'application/pdf' }));
    expect(apiPost.mock.calls[0][0]).toBe('/api/account/me/prayer-attachment');
    expect(axiosPost).not.toHaveBeenCalled();
  });
});
