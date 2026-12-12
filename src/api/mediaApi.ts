import api from './axios';
import type { ApiResponse } from '../types';

// SEC-003: every upload goes to our API, which checks the file's real type, re-encodes
// images (metadata stripped, WebP) and stores them. The browser never talks to Cloudinary
// and chooses nothing but the purpose of an admin upload.

export interface MediaUploadResult {
  url: string;
  publicId: string;
  format?: string;
  width?: number | null;
  height?: number | null;
  bytes?: number | null;
}

/** Where an admin image is used; the server maps each to a fixed folder. */
export type AdminMediaPurpose = 'sermons' | 'events' | 'hero' | 'books' | 'blog' | 'ministries' | 'email';

const progressHandler = (onProgress?: (percent: number) => void) =>
  onProgress
    ? (e: { loaded: number; total?: number }) => {
        if (e.total) onProgress(Math.round((e.loaded / e.total) * 100));
      }
    : undefined;

const fileForm = (file: File, extra?: Record<string, string>) => {
  const form = new FormData();
  form.append('file', file);
  for (const [k, v] of Object.entries(extra ?? {})) form.append(k, v);
  return form;
};

export const mediaApi = {
  /** Admin only: JPG/PNG/WEBP up to 10 MB. */
  uploadFile: (file: File, purpose: AdminMediaPurpose, onProgress?: (percent: number) => void) =>
    api.post<ApiResponse<MediaUploadResult>>('/api/admin/media', fileForm(file, { purpose }), {
      onUploadProgress: progressHandler(onProgress),
    }),

  /** Signed-in user: replaces their own avatar (JPG/PNG/WEBP up to 2 MB). */
  uploadProfilePicture: (file: File) =>
    api.post<ApiResponse<{ profilePictureUrl: string }>>('/api/account/me/profile-picture', fileForm(file)),

  /** Signed-in user: JPG/PNG/WEBP/PDF up to 5 MB; send the returned url as the prayer request's attachment. */
  uploadPrayerAttachment: (file: File) =>
    api.post<ApiResponse<MediaUploadResult>>('/api/account/me/prayer-attachment', fileForm(file)),
};
