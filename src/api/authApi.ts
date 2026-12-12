import api from './axios';
import type {
  ApiResponse,
  LoginDto,
  RegisterDto,
  ForgotPasswordDto,
  ResetPasswordDto,
  ResendConfirmationDto,
  LoginResponseDto
} from '../types';

export const authApi = {
  register: (dto: RegisterDto) =>
    api.post<ApiResponse<string>>('/api/auth/register', dto),

  login: (dto: LoginDto) =>
    api.post<ApiResponse<LoginResponseDto>>('/api/auth/login', dto),

  forgotPassword: (dto: ForgotPasswordDto) =>
    api.post<ApiResponse<string>>('/api/auth/forgot-password', dto),

  resetPassword: (dto: ResetPasswordDto) =>
    api.post<ApiResponse<string>>('/api/auth/reset-password', dto),

  resendConfirmation: (dto: ResendConfirmationDto) =>
    api.post<ApiResponse<string>>('/api/auth/resend-confirmation', dto),

  // AUTH-006: the /confirm-email page posts the token from the emailed link
  confirmEmail: (dto: { email: string; token: string }) =>
    api.post<ApiResponse<{ message: string }>>('/api/auth/confirm-email', dto),

  logout: () =>
    api.post('/api/auth/logout'),
};