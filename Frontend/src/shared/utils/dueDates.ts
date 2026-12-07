import { addDaysISO, daysInclusive } from './dateRange';
import { formatDate } from './formatDate';

/**
 * Dates of things paid every month or every few months (subscription bills, loan EMIs), as 'YYYY-MM-DD'.
 * Same rule as the backend (Backend/src/modules/subscriptions/billing.ts): a schedule falls on its `day`,
 * or on the month's last day when the month is shorter (31 Jan → 28 Feb → 31 Mar).
 */
export function shiftBillingDate(date: string, months: number, day: number): string {
  const [y, m] = date.split('-').map(Number) as [number, number];
  const index = y * 12 + (m - 1) + months;
  const year = Math.floor(index / 12);
  const month1 = (index % 12) + 1;
  const d = Math.min(day, new Date(Date.UTC(year, month1, 0)).getUTCDate());
  return `${String(year).padStart(4, '0')}-${String(month1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

/** Whole months from `from`'s month to `to`'s month. */
export const monthsBetween = (from: string, to: string) => {
  const index = (d: string) => Number(d.slice(0, 4)) * 12 + Number(d.slice(5, 7));
  return index(to) - index(from);
};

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
