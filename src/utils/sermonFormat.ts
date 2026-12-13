import type { SermonDto } from '../types';
import { formatDate } from './dates';

/** "9 May 2026" (sermon dates are calendar days, never shifted). */
export const sermonDate = (s: Pick<SermonDto, 'sermonDate'>) =>
  formatDate(s.sermonDate, 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

export const sermonPath = (s: Pick<SermonDto, 'slug' | 'id'>) => `/sermons/${s.slug || s.id}`;
