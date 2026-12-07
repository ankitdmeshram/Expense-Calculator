import { addDaysISO, daysInclusive } from '@/shared/utils/dateRange';
import { formatDate } from '@/shared/utils/formatDate';

/** Same rule as the backend (subscriptions/billing.ts): bill on `billingDay`, or the month's last day. */
export function shiftBillingDate(date: string, months: number, billingDay: number): string {
  const [y, m] = date.split('-').map(Number) as [number, number];
  const index = y * 12 + (m - 1) + months;
  const year = Math.floor(index / 12);
  const month1 = (index % 12) + 1;
  const day = Math.min(billingDay, new Date(Date.UTC(year, month1, 0)).getUTCDate());
  return `${year}-${String(month1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** How often it bills, in the form's menu and on the page. */
export const INTERVAL_OPTIONS = [
  { months: 1, label: 'Monthly' },
  { months: 2, label: 'Every 2 months' },
  { months: 3, label: 'Quarterly' },
  { months: 4, label: 'Every 4 months' },
  { months: 6, label: 'Every 6 months' },
  { months: 12, label: 'Yearly' },
  { months: 24, label: 'Every 2 years' },
  { months: 36, label: 'Every 3 years' },
];

export const intervalLabel = (months: number) =>
  INTERVAL_OPTIONS.find((o) => o.months === months)?.label ?? `Every ${months} months`;

/** "/mo", "/yr", "/3 mo" after an amount. */
export const perInterval = (months: number) => (months === 1 ? '/mo' : months === 12 ? '/yr' : `/${months} mo`);

export type DueTone = 'overdue' | 'soon' | 'later';

/** Where a bill stands from `today`'s point of view: "Overdue by 3 days", "Due today", "In 5 days", "15 Jan 2027". */
export function dueInfo(dueDate: string, today: string): { label: string; tone: DueTone; days: number } {
  const days = dueDate >= today ? daysInclusive(today, dueDate) - 1 : -(daysInclusive(dueDate, today) - 1);
  if (days < 0) return { label: `Overdue by ${-days} ${days === -1 ? 'day' : 'days'}`, tone: 'overdue', days };
  if (days === 0) return { label: 'Due today', tone: 'soon', days };
  if (days === 1) return { label: 'Due tomorrow', tone: 'soon', days };
  if (days <= 7) return { label: `In ${days} days`, tone: 'soon', days };
  return { label: formatDate(dueDate), tone: 'later', days };
}

/** A bill's distance from today in words: "Overdue by 3 days", "Today", "Tomorrow", "In 19 days", "In 4 months". */
export function relativeDue(dueDate: string, today: string): string {
  const { days, label, tone } = dueInfo(dueDate, today);
  if (tone === 'overdue') return label;
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days <= 60) return `In ${days} days`;
  const months = Math.round(days / 30.44);
  return months < 24 ? `In ${months} months` : `In ${Math.round(days / 365.25)} years`;
}

/** Bills worth showing as "upcoming": overdue ones and those due within `withinDays`. */
export const isUpcoming = (dueDate: string, today: string, withinDays = 30) => dueDate <= addDaysISO(today, withinDays);
