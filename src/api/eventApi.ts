import api from './axios';
import type { ApiResponse, PagedResult, EventDto } from '../types';

export interface EventRegistrationDto {
  id: number;
  eventId: number;
  eventTitle: string;
  fullName: string;
  email: string;
  phoneNumber: string | null;
  registeredAt: string;
}

export interface EventRegistrationsDto {
  eventId: number;
  eventTitle: string;
  count: number;
  registrations: EventRegistrationDto[];
}

export interface CreateEventDto {
  title: string;
  description?: string;
  startDate: string;
  endDate: string;
  location: string;
  imageUrl?: string;
  module: string;
  ministryId?: number | null;
  acceptsRegistrations: boolean;
  acceptsDonations: boolean;
  donationLabel?: string;
  isFeaturedOnHome?: boolean;
  conferenceTheme?: string;
  anchorScripture?: string;
  anchorScriptureReference?: string;
  /** Email members about this event (once). Off unless the admin ticks it. */
  notifyMembers?: boolean;
}

export interface UpdateEventDto {
  title: string;
  description?: string;
  startDate: string;
  endDate: string;
  location: string;
  imageUrl?: string;
  isCancelled: boolean;
  ministryId?: number | null;
  acceptsRegistrations: boolean;
  acceptsDonations: boolean;
  donationLabel?: string;
  isFeaturedOnHome?: boolean;
  conferenceTheme?: string;
  anchorScripture?: string;
  anchorScriptureReference?: string;
  /** Email members about this event (once). Off unless the admin ticks it. */
  notifyMembers?: boolean;
}

export interface RegisterForEventDto {
  fullName: string;
  email: string;
  phoneNumber?: string | null;
}

export const eventApi = {
  // API-006: the one place that registers someone for an event (was raw api.post in three pages).
  // Errors: 409 event_full / already_registered, 400 if closed — show them with getErrorMessage().
  register: (eventId: number, dto: RegisterForEventDto) =>
    api.post<ApiResponse<EventRegistrationDto>>(`/api/ministry/events/${eventId}/register`, {
      ...dto,
      phoneNumber: dto.phoneNumber?.trim() || null,
    }),

  getUpcoming: (params?: { pageNumber?: number; pageSize?: number }) =>
    api.get<ApiResponse<PagedResult<EventDto>>>('/api/ministry/events', {
      params: { ...params, upcomingOnly: true, isCancelled: false }
    }),

  getOngoing: (params?: { pageNumber?: number; pageSize?: number }) =>
    api.get<ApiResponse<PagedResult<EventDto>>>('/api/ministry/events', {
      params: { ...params, ongoingOnly: true, isCancelled: false }
    }),

  getPast: (params?: { pageNumber?: number; pageSize?: number }) =>
    api.get<ApiResponse<PagedResult<EventDto>>>('/api/ministry/events', {
      params: { ...params, pastOnly: true, sortBy: 'startdate', isDescending: true }
    }),

  getAll: (params?: {
    pageNumber?: number;
    pageSize?: number;
    module?: string;
    upcomingOnly?: boolean;
    isCancelled?: boolean;
    isFeaturedOnHome?: boolean;
  }) =>
    api.get<ApiResponse<PagedResult<EventDto>>>('/api/ministry/events', { params }),

  getById: (id: number) =>
    api.get<ApiResponse<EventDto>>(`/api/ministry/events/${id}`),

  /** ADM-009: admin only. */
  getRegistrations: (id: number) =>
    api.get<ApiResponse<EventRegistrationsDto>>(`/api/admin/events/${id}/registrations`),

  getBySlug: (slug: string) =>
    api.get<ApiResponse<EventDto>>(`/api/ministry/events/${slug}`),

  adminGetAll: (params?: {
    pageNumber?: number;
    pageSize?: number;
    title?: string;
    module?: string;
    location?: string;
    isCancelled?: boolean;
  }) =>
    api.get<ApiResponse<PagedResult<EventDto>>>('/api/admin/events', { params }),

  create: (dto: CreateEventDto) =>
    api.post<ApiResponse<EventDto>>('/api/admin/events', dto),

  update: (id: number, dto: UpdateEventDto) =>
    api.put<ApiResponse<EventDto>>(`/api/admin/events/${id}`, dto),

  delete: (id: number) =>
    api.delete<ApiResponse<null>>(`/api/admin/events/${id}`),
};