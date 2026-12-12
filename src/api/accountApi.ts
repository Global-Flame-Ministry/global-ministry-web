import api from './axios';
import type {
  ApiResponse,
  MyProfileDto,
  MyPrayerRequestDto,
  MyRegistrationDto,
  MyDonationDto,
} from '../types';

export const accountApi = {
  getProfile: () =>
    api.get<ApiResponse<MyProfileDto>>('/api/account/me'),

  updateProfile: (dto: {
    firstName: string;
    lastName: string;
    userName?: string;
  }) =>
    api.put<ApiResponse<MyProfileDto>>('/api/account/me', dto),


  getMyPrayerRequests: () =>
    api.get<ApiResponse<MyPrayerRequestDto[]>>(
      '/api/account/me/prayer-requests'
    ),

  getMyRegistrations: () =>
    api.get<ApiResponse<MyRegistrationDto[]>>(
      '/api/account/me/registrations'
    ),

  getMyDonations: () =>
    api.get<ApiResponse<MyDonationDto[]>>(
      '/api/account/me/donations'
    ),

  // AUTH-004: other sessions end; the response carries a fresh access token for this one
  changePassword: (dto: { currentPassword: string; newPassword: string; confirmPassword: string }) =>
    api.post<ApiResponse<{ message: string; accessToken: string }>>('/api/account/me/change-password', dto),

  // Step 1 — request email change, sends confirmation to new email
  requestEmailChange: (newEmail: string, currentPassword: string) =>
    api.post<ApiResponse<{ message: string }>>(
      '/api/account/me/request-email-change',
      { newEmail, currentPassword }
    ),

  // Step 2 — confirm with token from email link
  confirmEmailChange: (newEmail: string, token: string) =>
    api.post<ApiResponse<{ message: string }>>(
      '/api/account/me/confirm-email-change',
      { newEmail, token }
    ),
};