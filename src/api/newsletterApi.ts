import api from './axios';
import type { ApiResponse, PagedResult } from '../types';

/** What subscribers can choose to hear about. The blog newsletter is "Blog". */
export const NEWSLETTER_TOPICS = [
  { value: 'Blog', label: 'New blog posts' },
  { value: 'Events', label: 'Events' },
  { value: 'Announcements', label: 'Announcements and church news' },
] as const;
export type NewsletterTopic = (typeof NEWSLETTER_TOPICS)[number]['value'];

/** Where on the site someone signed up. Stored with the consent record. */
export type NewsletterSource = 'home' | 'blog' | 'post' | 'footer' | 'account' | 'page';

export interface NewsletterPreferences {
  email: string;
  name: string | null;
  status: 'Pending' | 'Active' | 'Unsubscribed';
  topics: NewsletterTopic[];
}

export interface NewsletterConfirmResult {
  status: 'confirmed';
  email: string;
  topics: NewsletterTopic[];
  preferencesToken: string;
}

export interface NewsletterStats { active: number; pending: number; unsubscribed: number; activeBlog: number }

export interface NewsletterSubscriberRow {
  id: number;
  email: string;
  name: string | null;
  status: 'Pending' | 'Active' | 'Unsubscribed';
  topics: NewsletterTopic[];
  source: string;
  isMember: boolean;
  requestedAt: string;
  consentedAt: string | null;
  consentVersion: string | null;
  unsubscribedAt: string | null;
  /** When the confirmation email (or a reminder) last went out. */
  lastEmailedAt: string | null;
}

export interface NewsletterReminderResult { sent: number; skipped: number }

export interface NewsletterCampaignRow {
  id: number;
  blogPostId: number;
  subject: string;
  postSlug: string | null;
  status: 'Queued' | 'Sending' | 'Sent' | 'PartiallySent' | 'Failed';
  totalRecipients: number;
  sentCount: number;
  failedCount: number;
  skippedCount: number;
  createdByName: string | null;
  createdAt: string;
  completedAt: string | null;
}

/** A saved post (blogPostId) or the editor's unsaved content. */
export interface NewsletterPreviewInput {
  blogPostId?: number;
  title?: string;
  excerpt?: string;
  coverImageUrl?: string;
  slug?: string;
}

const data = <T>(r: { data: ApiResponse<T> }) => r.data.data as T;

export const newsletterApi = {
  subscribe: (body: { email: string; name?: string; topics: NewsletterTopic[]; source: NewsletterSource; website?: string }) =>
    api.post<ApiResponse<{ message: string }>>('/api/newsletter/subscribe', body).then(data),
  confirm: (token: string) =>
    api.post<ApiResponse<NewsletterConfirmResult>>('/api/newsletter/confirm', { token }).then(data),
  unsubscribe: (token: string) =>
    api.post<ApiResponse<{ status: string }>>('/api/newsletter/unsubscribe', { token }).then(data),
  resubscribe: (token: string) =>
    api.post<ApiResponse<{ message: string }>>('/api/newsletter/resubscribe', { token }).then(data),
  getPreferences: (token: string) =>
    api.get<ApiResponse<NewsletterPreferences>>('/api/newsletter/preferences', { params: { token } }).then(data),
  savePreferences: (token: string, body: { name?: string | null; topics: NewsletterTopic[] }) =>
    api.put<ApiResponse<NewsletterPreferences>>('/api/newsletter/preferences', { token, ...body }).then(data),

  // Signed-in member: "Send me updates".
  getAccount: () => api.get<ApiResponse<{ subscribed: boolean }>>('/api/newsletter/account').then(data),
  setAccount: (subscribed: boolean) =>
    api.put<ApiResponse<{ subscribed: boolean }>>('/api/newsletter/account', { subscribed }).then(data),

  // Admin.
  stats: () => api.get<ApiResponse<NewsletterStats>>('/api/admin/newsletter/stats').then(data),
  subscribers: (params: { search?: string; status?: string; pageNumber?: number; pageSize?: number }) =>
    api.get<ApiResponse<PagedResult<NewsletterSubscriberRow>>>('/api/admin/newsletter/subscribers', { params }).then(data),
  exportCsv: (params: { search?: string; status?: string }) =>
    api.get<Blob>('/api/admin/newsletter/subscribers/export', { params, responseType: 'blob' }).then((r) => r.data),
  removeSubscriber: (id: number) => api.delete(`/api/admin/newsletter/subscribers/${id}`),
  /** Sends one not-confirmed person the confirmation email again. */
  remind: (id: number) =>
    api.post<ApiResponse<NewsletterReminderResult>>(`/api/admin/newsletter/subscribers/${id}/remind`).then(data),
  /** Reminds everyone not confirmed; anyone emailed in the last 24 hours is skipped. */
  remindAll: () =>
    api.post<ApiResponse<NewsletterReminderResult>>('/api/admin/newsletter/subscribers/remind-pending').then(data),
  campaigns: (params: { pageNumber?: number; pageSize?: number } = {}) =>
    api.get<ApiResponse<PagedResult<NewsletterCampaignRow>>>('/api/admin/newsletter/campaigns', { params }).then(data),
  campaignForPost: (postId: number) =>
    api.get<ApiResponse<{ campaign: NewsletterCampaignRow | null }>>(`/api/admin/newsletter/campaigns/for-post/${postId}`)
      .then((r) => r.data.data?.campaign ?? null),
  preview: (body: NewsletterPreviewInput) =>
    api.post<ApiResponse<{ subject: string; html: string }>>('/api/admin/newsletter/preview', body).then(data),
  sendTest: (body: NewsletterPreviewInput) =>
    api.post<ApiResponse<{ message: string }>>('/api/admin/newsletter/test', body).then(data),
};
