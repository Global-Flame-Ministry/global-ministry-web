import api from './axios';
import type {
  ApiResponse,
  PagedResult,
  SendBulkEmailDto,
  BulkEmailResponseDto,
  BulkEmailStatsDto,
  BulkEmailRecipientOption,
} from '../types';

export const bulkEmailApi = {
  // POST /api/admin/bulk-email/send
  sendNow: (dto: SendBulkEmailDto) =>
    api.post<ApiResponse<BulkEmailResponseDto>>(
      '/api/admin/bulk-email/send', dto),

  // POST /api/admin/bulk-email/schedule
  schedule: (dto: SendBulkEmailDto) =>
    api.post<ApiResponse<BulkEmailResponseDto>>(
      '/api/admin/bulk-email/schedule', dto),

  // GET /api/admin/bulk-email/history
  getHistory: (params?: {
    pageNumber?: number;
    pageSize?: number;
    subject?: string;
    status?: string;
    targetGroup?: string;
    fromDate?: string;
    toDate?: string;
    sortBy?: string;
    isDescending?: boolean;
  }) =>
    api.get<ApiResponse<PagedResult<BulkEmailResponseDto>>>(
      '/api/admin/bulk-email/history', { params }),

  // GET /api/admin/bulk-email/stats
  getStats: () =>
    api.get<ApiResponse<BulkEmailStatsDto>>(
      '/api/admin/bulk-email/stats'),

  // GET /api/admin/bulk-email/recipients: registered members to pick for a custom email (main admin)
  getRecipients: () =>
    api.get<ApiResponse<BulkEmailRecipientOption[]>>('/api/admin/bulk-email/recipients'),

  // DELETE /api/admin/bulk-email/{id}/record: remove a finished email from the history
  deleteRecord: (id: number) =>
    api.delete(`/api/admin/bulk-email/${id}/record`),

  // POST /api/admin/bulk-email/history/delete: remove several finished emails
  deleteMany: (ids: number[]) =>
    api.post<ApiResponse<{ deleted: number; skipped: number[] }>>('/api/admin/bulk-email/history/delete', { ids }),

  // DELETE /api/admin/bulk-email/{id}: cancels a scheduled email
  cancel: (id: number) =>
    api.delete<ApiResponse<null>>(
      `/api/admin/bulk-email/${id}`),
};