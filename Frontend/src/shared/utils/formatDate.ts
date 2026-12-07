import { DEFAULT_LOCALE } from '@/shared/constants/app';

/** "6 Dec 2026" */
export function formatDate(value: string | Date, locale = DEFAULT_LOCALE): string {
  // 'YYYY-MM-DD' is a calendar date: read it as local, or it can show as the previous day.
  const date =
    typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00`) : new Date(value);
  // An invalid date would make Intl throw and take the whole page down; show nothing instead.
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
}
