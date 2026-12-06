import { DEFAULT_LOCALE } from '@/shared/constants/app';

/** "6 Dec 2026" */
export function formatDate(value: string | Date, locale = DEFAULT_LOCALE): string {
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(value));
}
