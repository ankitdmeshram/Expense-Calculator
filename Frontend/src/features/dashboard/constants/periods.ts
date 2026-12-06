import { addDaysISO, daysInclusive, toISODate } from '../utils/dateRange';
import type { DateRange } from '../types/summary.types';

export interface PeriodPreset {
  id: string;
  label: string;
  /** The range for `today` (local calendar day). */
  range: (today: Date) => DateRange;
}

const monthStart = (today: Date, monthsBack = 0) =>
  toISODate(new Date(today.getFullYear(), today.getMonth() - monthsBack, 1));

/** Ranges offered on the dashboard; most end today so averages aren't diluted by future days. */
export const PERIOD_PRESETS: PeriodPreset[] = [
  { id: 'this-month', label: 'This month', range: (t) => ({ from: monthStart(t), to: toISODate(t) }) },
  {
    id: 'last-month',
    label: 'Last month',
    range: (t) => ({ from: monthStart(t, 1), to: toISODate(new Date(t.getFullYear(), t.getMonth(), 0)) }),
  },
  { id: 'last-30-days', label: 'Last 30 days', range: (t) => ({ from: addDaysISO(toISODate(t), -29), to: toISODate(t) }) },
  { id: 'last-3-months', label: 'Last 3 months', range: (t) => ({ from: monthStart(t, 2), to: toISODate(t) }) },
  { id: 'this-year', label: 'This year', range: (t) => ({ from: `${t.getFullYear()}-01-01`, to: toISODate(t) }) },
  { id: 'last-12-months', label: 'Last 12 months', range: (t) => ({ from: monthStart(t, 11), to: toISODate(t) }) },
];

export const DEFAULT_PERIOD_ID = 'this-month';
/** `?period=custom&from=YYYY-MM-DD&to=YYYY-MM-DD` */
export const CUSTOM_PERIOD_ID = 'custom';
/** Same limit as the API (Backend/src/modules/analytics/analytics.types.ts). */
export const MAX_RANGE_DAYS = 3660;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const isRealDate = (value: string) =>
  ISO_DATE.test(value) && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;

/** Why a range can't be used, or null when it's fine. */
export function rangeError({ from, to }: DateRange): string | null {
  if (!isRealDate(from) || !isRealDate(to)) return 'Pick both dates';
  if (from > to) return '“To” must be on or after “From”';
  if (daysInclusive(from, to) > MAX_RANGE_DAYS) return `Pick at most ${MAX_RANGE_DAYS} days (about 10 years)`;
  return null;
}

export interface ResolvedPeriod {
  /** A preset id, or CUSTOM_PERIOD_ID. */
  id: string;
  range: DateRange;
}

/**
 * The period described by the URL. Anything unknown or invalid (a typo, a hand-edited
 * custom range) falls back to the default preset instead of showing an error.
 */
export function resolvePeriod(params: URLSearchParams, today: Date): ResolvedPeriod {
  const id = params.get('period');
  if (id === CUSTOM_PERIOD_ID) {
    const range = { from: params.get('from') ?? '', to: params.get('to') ?? '' };
    if (!rangeError(range)) return { id, range };
  }
  const preset = PERIOD_PRESETS.find((p) => p.id === id) ?? PERIOD_PRESETS.find((p) => p.id === DEFAULT_PERIOD_ID)!;
  return { id: preset.id, range: preset.range(today) };
}
