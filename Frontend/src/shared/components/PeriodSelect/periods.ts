import type { DateRange } from '@/shared/types/common';
import { addDaysISO, daysInclusive, toISODate } from '@/shared/utils/dateRange';

export interface PeriodPreset {
  id: string;
  label: string;
  /** The range for `today` (local calendar day). */
  range: (today: Date) => DateRange;
  /** Shown after a divider in the menu (days/weeks, then months, then longer). */
  startsGroup?: boolean;
}

const monthStart = (today: Date, monthsBack = 0) =>
  toISODate(new Date(today.getFullYear(), today.getMonth() - monthsBack, 1));

/** Weeks start on Monday (ISO, as in India and the weekday chart). */
const weekStart = (today: Date) => addDaysISO(toISODate(today), -((today.getDay() + 6) % 7));
const day = (date: string): DateRange => ({ from: date, to: date });

/** The ready-made periods; most end today so averages aren't diluted by future days. */
export const PERIOD_PRESETS: PeriodPreset[] = [
  { id: 'today', label: 'Today', range: (t) => day(toISODate(t)) },
  { id: 'yesterday', label: 'Yesterday', range: (t) => day(addDaysISO(toISODate(t), -1)) },
  { id: 'this-week', label: 'This week', range: (t) => ({ from: weekStart(t), to: toISODate(t) }) },
  {
    id: 'last-week',
    label: 'Last week',
    range: (t) => ({ from: addDaysISO(weekStart(t), -7), to: addDaysISO(weekStart(t), -1) }),
  },
  {
    id: 'this-month',
    label: 'This month',
    startsGroup: true,
    range: (t) => ({ from: monthStart(t), to: toISODate(t) }),
  },
  {
    id: 'last-month',
    label: 'Last month',
    range: (t) => ({ from: monthStart(t, 1), to: toISODate(new Date(t.getFullYear(), t.getMonth(), 0)) }),
  },
  {
    id: 'last-30-days',
    label: 'Last 30 days',
    startsGroup: true,
    range: (t) => ({ from: addDaysISO(toISODate(t), -29), to: toISODate(t) }),
  },
  { id: 'last-3-months', label: 'Last 3 months', range: (t) => ({ from: monthStart(t, 2), to: toISODate(t) }) },
  { id: 'this-year', label: 'This year', range: (t) => ({ from: `${t.getFullYear()}-01-01`, to: toISODate(t) }) },
  { id: 'last-12-months', label: 'Last 12 months', range: (t) => ({ from: monthStart(t, 11), to: toISODate(t) }) },
];

/** Any From–To the user picks. */
export const CUSTOM_PERIOD_ID = 'custom';
/** No date limit (offered only where it makes sense, e.g. the expense list). */
export const ALL_PERIOD_ID = 'all';
/** Same limit as the API (Backend/src/modules/analytics/analytics.types.ts). */
export const MAX_RANGE_DAYS = 3660;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
export const isRealDate = (value: string) =>
  ISO_DATE.test(value) && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;

/** Why a range can't be used, or null when it's fine. */
export function rangeError({ from, to }: DateRange): string | null {
  if (!isRealDate(from) || !isRealDate(to)) return 'Pick both dates';
  if (from > to) return '“To” must be on or after “From”';
  if (daysInclusive(from, to) > MAX_RANGE_DAYS) return `Pick at most ${MAX_RANGE_DAYS} days (about 10 years)`;
  return null;
}

/**
 * The preset whose dates are exactly `range` today (so 1 Dec–7 Dec reads "This month"), else CUSTOM_PERIOD_ID.
 * When two presets give the same dates (on a Monday, "Today" = "This week"), `preferredId` wins if it
 * matches (the one the user actually picked), otherwise the first in the list.
 */
export function periodIdOf(range: DateRange, today: Date, preferredId?: string | null): string {
  const matches = (p: PeriodPreset) => {
    const r = p.range(today);
    return r.from === range.from && r.to === range.to;
  };
  const preferred = PERIOD_PRESETS.find((p) => p.id === preferredId);
  if (preferred && matches(preferred)) return preferred.id;
  return PERIOD_PRESETS.find(matches)?.id ?? CUSTOM_PERIOD_ID;
}
