import type { EventRegistrationDto } from '../api/eventApi';
import { formatDateTime } from './dates';
import { toCsv } from './csv';

/** ADM-009: the registrations export: one row per person, times in Lagos time. */
export const registrationsCsv = (rows: EventRegistrationDto[]) =>
  toCsv([
    ['Name', 'Email', 'Phone', 'Registered (Lagos time)'],
    ...rows.map(r => [r.fullName, r.email, r.phoneNumber ?? '', formatDateTime(r.registeredAt, 'en-GB')]),
  ]);
