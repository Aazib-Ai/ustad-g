/**
 * apps/mobile/src/constants/index.ts
 * 
 * App constants — non-secret configuration values.
 */

export const APP_NAME = 'Ustad G';
export const APP_TAGLINE = 'Trusted Ustads For Every Home Need';

export const BOOKING_CODE_PREFIX = 'UG';
export const MAX_INPUT_LENGTH = 500;
export const MAX_NAME_LENGTH = 100;
export const MAX_LOCATION_LENGTH = 200;
export const MIN_TOUCH_TARGET = 44;

export const DEFAULT_CITY = 'Islamabad';

export const SERVICE_CATEGORIES = [
  { slug: 'ac-technician', name: 'AC Technician', icon: 'snowflake' },
  { slug: 'electrician', name: 'Electrician', icon: 'zap' },
  { slug: 'plumber', name: 'Plumber', icon: 'droplet' },
  { slug: 'tutor', name: 'Tutor', icon: 'book-open' },
  { slug: 'beautician', name: 'Beautician', icon: 'scissors' },
  { slug: 'cleaner', name: 'Cleaner', icon: 'sparkles' },
  { slug: 'carpenter', name: 'Carpenter', icon: 'hammer' },
  { slug: 'mechanic', name: 'Mechanic', icon: 'wrench' },
] as const;

export const BOOKING_STATUSES = {
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
} as const;
