import { expenseService, matchesConditions, type ConditionSet, type Expense } from '@/features/expenses';
import { addDaysISO, daysInclusive, eachDayISO, eachMonthISO } from '@/shared/utils/dateRange';
import type { DateRange, SpendingSummary, Totals } from '../types/summary.types';
import type { AnalyticsService } from './analyticsService.types';

/**
 * In-browser stand-in for GET /analytics/summary (VITE_USE_MOCK_API=true): reads the
 * (mock) expenses through the expenses feature's public API and adds them up like the backend.
 */
const MAX_DAILY_BUCKET_DAYS = 62;

async function allExpenses(conditions: ConditionSet): Promise<Expense[]> {
  const { items } = await expenseService.list({ page: 1, pageSize: 100_000 });
  return items.filter((e) => matchesConditions(e, conditions));
}

const sum = (items: Expense[]): Totals => ({
  amount: Math.round(items.reduce((total, e) => total + e.amount * 100, 0)) / 100,
  count: items.length,
});

const inRange = (items: Expense[], { from, to }: DateRange) => items.filter((e) => e.date >= from && e.date <= to);

/** ISO weekday of a 'YYYY-MM-DD' date: 1 = Monday … 7 = Sunday. */
const weekdayOf = (date: string) => ((new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7) + 1;

export const mockAnalyticsService: AnalyticsService = {
  async summary(range, conditions) {
    const all = await allExpenses(conditions);
    const days = daysInclusive(range.from, range.to);
    const granularity = days <= MAX_DAILY_BUCKET_DAYS ? 'day' : 'month';
    const current = inRange(all, range);
    const previousRange = { from: addDaysISO(range.from, -days), to: addDaysISO(range.from, -1) };
    const total = sum(current);

    const categories = new Map<string, Expense[]>();
    for (const e of current) categories.set(e.category.id, [...(categories.get(e.category.id) ?? []), e]);
    const previousItems = inRange(all, previousRange);

    const periodOf = (date: string) => (granularity === 'day' ? date : date.slice(0, 7));
    const periods = granularity === 'day' ? eachDayISO(range.from, range.to) : eachMonthISO(range.from, range.to);

    const summary: SpendingSummary = {
      ...range,
      granularity,
      total: { ...total, dailyAverage: Math.round((total.amount / days) * 100) / 100 },
      previous: { ...previousRange, ...sum(previousItems) },
      byCategory: [...categories.values()]
        .map((items) => {
          const t = sum(items);
          const category = items[0]!.category;
          return {
            category,
            ...t,
            share: total.amount > 0 ? t.amount / total.amount : 0,
            previousAmount: sum(previousItems.filter((e) => e.category.id === category.id)).amount,
          };
        })
        .sort((a, b) => b.amount - a.amount),
      overTime: periods.map((period) => ({ period, ...sum(current.filter((e) => periodOf(e.date) === period)) })),
      byWeekday: [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({
        weekday,
        ...sum(current.filter((e) => weekdayOf(e.date) === weekday)),
      })),
    };
    return summary;
  },
};
