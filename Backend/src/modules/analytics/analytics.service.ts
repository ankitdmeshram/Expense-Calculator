import type { AnalyticsRepository } from './analytics.repository.js';
import {
  MAX_DAILY_BUCKET_DAYS,
  type DateRange,
  type Granularity,
  type PeriodTotal,
  type Summary,
} from './analytics.types.js';
import { addDays, daysInclusive, eachDay, eachMonth } from './dateRange.js';

/** Money is rounded to paise/cents after any division, so the API never returns 33.333333. */
const round2 = (n: number) => Math.round(n * 100) / 100;

/** Spending summaries for the dashboard. Knows nothing about HTTP or Knex. */
export class AnalyticsService {
  constructor(private readonly analytics: AnalyticsRepository) {}

  async summary(userId: string, range: DateRange): Promise<Summary> {
    const days = daysInclusive(range.from, range.to);
    const granularity: Granularity = days <= MAX_DAILY_BUCKET_DAYS ? 'day' : 'month';
    const previousRange = { from: addDays(range.from, -days), to: addDays(range.from, -1) };

    const [total, previous, byCategory, previousByCategory, overTime, byWeekday] = await Promise.all([
      this.analytics.totals(userId, range),
      this.analytics.totals(userId, previousRange),
      this.analytics.byCategory(userId, range),
      this.analytics.byCategory(userId, previousRange),
      this.analytics.overTime(userId, range, granularity),
      this.analytics.byWeekday(userId, range),
    ]);

    const previousAmounts = new Map(previousByCategory.map((c) => [c.category.id, c.amount]));

    return {
      ...range,
      granularity,
      total: { ...total, dailyAverage: round2(total.amount / days) },
      previous: { ...previousRange, ...previous },
      byCategory: byCategory.map((c) => ({
        ...c,
        share: total.amount > 0 ? c.amount / total.amount : 0,
        previousAmount: previousAmounts.get(c.category.id) ?? 0,
      })),
      overTime: fillPeriods(overTime, granularity === 'day' ? eachDay(range.from, range.to) : eachMonth(range.from, range.to)),
      byWeekday: [1, 2, 3, 4, 5, 6, 7].map(
        (weekday) => byWeekday.find((w) => w.weekday === weekday) ?? { weekday, amount: 0, count: 0 },
      ),
    };
  }
}

/** One entry per period, in order; periods without expenses get zeros so charts have no gaps. */
function fillPeriods(found: PeriodTotal[], periods: string[]): PeriodTotal[] {
  const byPeriod = new Map(found.map((p) => [p.period, p]));
  return periods.map((period) => byPeriod.get(period) ?? { period, amount: 0, count: 0 });
}
