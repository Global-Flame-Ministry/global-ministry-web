import axios from 'axios';
import api from './axios';
import type { ApiResponse } from '../types';

export interface MediaUploadResult {
  url: string;
  publicId: string;
  resourceType?: string;
  format?: string;
  duration?: number | null;
  bytes?: number | null;
  width?: number | null;
  height?: number | null;
  pageCount?: number | null;
}

/**
 * Where an upload is going. The server picks the Cloudinary folder and allowed
 * formats for each purpose and signs them, so the browser cannot change them.
 * image / video / audio are for admins; profile / prayer-attachment for any signed-in user.
 */
export type UploadPurpose = 'image' | 'video' | 'audio' | 'profile' | 'prayer-attachment';

export interface UploadSignature {
  signature: string;
  timestamp: string;
  cloudName: string;
  apiKey: string;
  folder: string;
  allowedFormats: string;
  maxBytes: number;
}

interface CloudinaryUploadResponse {
  secure_url?: string;
  public_id?: string;
  resource_type?: string;
  format?: string;
  duration?: number;
  bytes?: number;
  width?: number;
  height?: number;
  pages?: number;
}

const getUploadSignature = async (purpose: UploadPurpose): Promise<UploadSignature> => {
  const res = await api.post<ApiResponse<UploadSignature>>('/api/media/sign-upload', { purpose });
  const sig = res.data?.data;
  if (!sig?.signature || !sig.cloudName || !sig.apiKey) {
    throw new Error('Cloudinary is not configured.');
  }
  return sig;
};

// Uploads go straight from the browser to Cloudinary (relaying large files through
// the API trips Heroku's 30s request timeout). Each upload carries a short-lived
// signature from our API covering the folder, allowed formats and timestamp.
export const mediaApi = {
  uploadFile: async (
    file: File,
    purpose: UploadPurpose,
    onProgress?: (percent: number) => void
  ): Promise<{ data: ApiResponse<MediaUploadResult> }> => {
    const sig = await getUploadSignature(purpose);

    if (sig.maxBytes && file.size > sig.maxBytes) {
      throw new Error(`File is too large (max ${Math.round(sig.maxBytes / (1024 * 1024))} MB).`);
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('api_key', sig.apiKey);
    formData.append('timestamp', sig.timestamp);
    formData.append('signature', sig.signature);
    formData.append('folder', sig.folder);
    formData.append('allowed_formats', sig.allowedFormats);

    const { data } = await axios.post<CloudinaryUploadResponse>(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(sig.cloudName)}/auto/upload`,
      formData,
      {
        onUploadProgress: (e) => {
          if (onProgress && e.total) {
            onProgress(Math.round((e.loaded / e.total) * 100));
          }
        },
      }
    );

    return {
      data: {
        isSuccess: true,
        message: 'Upload successful',
        data: {
          url: data.secure_url ?? '',
          publicId: data.public_id ?? '',
          resourceType: data.resource_type,
          format: data.format,
          duration: data.duration ?? null,
          bytes: data.bytes ?? null,
          width: data.width ?? null,
          height: data.height ?? null,
          pageCount: data.pages ?? null,
        },
        errors: null,
      },
    };
  },
};
