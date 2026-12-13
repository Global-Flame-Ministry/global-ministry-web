/**
 * API-008: the API sends and accepts enum *names* (global StringEnumConverter).
 * These mirror the backend enums in Models/. Keep the two in step.
 */

export const SERMON_CATEGORIES = ['Conference', 'PowerService', 'MorningGlory'] as const;
export type SermonCategory = (typeof SERMON_CATEGORIES)[number];
export const SERMON_CATEGORY_LABELS: Record<SermonCategory, string> = {
  Conference: 'Conference',
  PowerService: 'Power Service',
  MorningGlory: 'Morning Glory',
};

export type CounsellingStatus = 'New' | 'Assigned' | 'InProgress' | 'Completed' | 'Closed';
export const COUNSELLING_STATUS_LABELS: Record<CounsellingStatus, string> = {
  New: 'New', Assigned: 'Assigned', InProgress: 'In Progress', Completed: 'Completed', Closed: 'Closed',
};

export type ContactMessageStatus = 'New' | 'Read' | 'Responded' | 'Closed';
export type ContactMessageType = 'General' | 'JoinRequest' | 'Counselling' | 'Feedback';
export const CONTACT_TYPE_LABELS: Record<ContactMessageType, string> = {
  General: 'General', JoinRequest: 'Join Request', Counselling: 'Counselling', Feedback: 'Feedback',
};

export type TestimonyStatus = 'Pending' | 'Approved' | 'Rejected';

/** Readable label for an enum name the API returned; falls back to splitting PascalCase. */
export const enumLabel = (value: string, labels?: Record<string, string>) =>
  labels?.[value] ?? value.replace(/([a-z])([A-Z])/g, '$1 $2');
