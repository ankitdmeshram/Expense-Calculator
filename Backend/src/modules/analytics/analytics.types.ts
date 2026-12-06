import type { CategoryRef } from '../categories/category.types.js';

/** Up to this many days the time series is per day; longer ranges are per month. */
export const MAX_DAILY_BUCKET_DAYS = 62;
/** Longest range one request may ask for (about 10 years). */
export const MAX_RANGE_DAYS = 3660;

export type Granularity = 'day' | 'month';

export interface DateRange {
  /** 'YYYY-MM-DD', included */
  from: string;
  /** 'YYYY-MM-DD', included */
  to: string;
}

export interface Totals {
  amount: number;
  count: number;
}

export interface CategoryTotal extends Totals {
  category: CategoryRef;
}

export interface PeriodTotal extends Totals {
  /** 'YYYY-MM-DD' for days, 'YYYY-MM' for months */
  period: string;
}

export interface WeekdayTotal extends Totals {
  /** ISO weekday: 1 = Monday … 7 = Sunday */
  weekday: number;
}

/** Everything the dashboard needs for one date range. */
export interface Summary extends DateRange {
  granularity: Granularity;
  total: Totals & { dailyAverage: number };
  /** Same number of days, right before `from`. */
  previous: DateRange & Totals;
  /**
   * Categories with spending in the range, largest first. `share` is the part of the total (0–1);
   * `previousAmount` is what the category had in the previous period (0 if nothing).
   */
  byCategory: (CategoryTotal & { share: number; previousAmount: number })[];
  /** Every bucket in the range, zero-filled. */
  overTime: PeriodTotal[];
  /** Monday to Sunday, zero-filled. */
  byWeekday: WeekdayTotal[];
}
