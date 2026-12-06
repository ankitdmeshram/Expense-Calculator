import type { CategoryRef } from '@/features/categories';
import type { ISODateString } from '@/shared/types/common';

// Mirrors Backend/src/modules/analytics/analytics.types.ts (Summary).

export interface DateRange {
  from: ISODateString;
  to: ISODateString;
}

export interface Totals {
  amount: number;
  count: number;
}

export type Granularity = 'day' | 'month';

export interface SpendingSummary extends DateRange {
  /** Per day up to 62 days, otherwise per month. */
  granularity: Granularity;
  total: Totals & { dailyAverage: number };
  /** The same number of days right before `from`. */
  previous: DateRange & Totals;
  /** Categories with spending, largest first; `share` is 0–1; `previousAmount` is the previous period's (0 if none). */
  byCategory: (Totals & { category: CategoryRef; share: number; previousAmount: number })[];
  /** Every bucket, zero-filled. `period` is 'YYYY-MM-DD' or 'YYYY-MM'. */
  overTime: (Totals & { period: string })[];
  /** Monday (1) to Sunday (7), zero-filled. */
  byWeekday: (Totals & { weekday: number })[];
}
