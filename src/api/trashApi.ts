import api from './axios';
import type { ApiResponse } from '../types';

/** ADM-004: "Recently deleted" (soft-deleted content). */
export interface TrashItemDto {
  type: string;
  typeLabel: string;
  id: number;
  title: string;
  deletedOn: string | null;
}

export const trashApi = {
  list: (type?: string) =>
    api.get<ApiResponse<TrashItemDto[]>>('/api/admin/trash', { params: type ? { type } : undefined }),
  restore: (type: string, id: number) =>
    api.post<ApiResponse<null>>(`/api/admin/trash/${encodeURIComponent(type)}/${id}/restore`),
  deleteForever: (type: string, id: number) =>
    api.delete<ApiResponse<null>>(`/api/admin/trash/${encodeURIComponent(type)}/${id}`),
};
