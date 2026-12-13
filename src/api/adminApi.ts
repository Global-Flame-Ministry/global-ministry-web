import api from './axios';
import type {
  ApiResponse,
  UserDto,
  DashboardStatsDto,
  PagedResult,
  DonationResponseDto,
  DonationStatsDto,
} from '../types';

// API-006: book admin calls live in bookApi only.

export const adminApi = {
  // ── USERS ──────────────────────────────────────────────────────────────────
  getUsers: (params?: {
    pageNumber?: number;
    pageSize?: number;
    email?: string;
    fullName?: string;
  }) =>
    api.get<ApiResponse<UserDto[]>>('/api/admin/users', { params }),

  getUserById: (id: string) =>
    api.get<ApiResponse<UserDto>>(`/api/admin/users/${id}`),

  deleteUser: (id: string) =>
    api.delete<ApiResponse<null>>(`/api/admin/users/${id}`),

  assignRole: (userId: string, role: string) =>
    api.post<ApiResponse<null>>('/api/admin/users/assign-role', { userId, role }),

  // ── DASHBOARD ──────────────────────────────────────────────────────────────
  getDashboardStats: () =>
    api.get<ApiResponse<DashboardStatsDto>>('/api/admin/dashboard'),

  // ── DONATIONS ──────────────────────────────────────────────────────────────
  getDonations: (params?: {
    pageNumber?: number;
    pageSize?: number;
    donorName?: string;
    donorEmail?: string;
    status?: string;
    donationType?: string;
    paymentMethod?: string;
    currency?: string;
    fromDate?: string;
    toDate?: string;
    sortBy?: string;
    isDescending?: boolean;
  }) =>
    api.get<ApiResponse<PagedResult<DonationResponseDto>>>('/api/admin/donations', { params }),

  getDonationById: (id: number) =>
    api.get<ApiResponse<DonationResponseDto>>(`/api/admin/donations/${id}`),

  getDonationStats: () =>
    api.get<ApiResponse<DonationStatsDto>>('/api/admin/donations/stats'),
};