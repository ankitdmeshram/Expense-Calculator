import type { Db } from '../../db/knex.js';
import { applyConditions, type ConditionSet } from '../expenses/expense.conditions.js';
import type { CategoryTotal, DateRange, Granularity, PeriodTotal, Totals, WeekdayTotal } from './analytics.types.js';

/**
 * Read-only aggregates over one user's expenses that match `filter` (see expense.conditions.ts).
 * Sums are done in SQL on exact DECIMALs.
 */
export interface AnalyticsRepository {
  totals(userId: string, range: DateRange, filter: ConditionSet): Promise<Totals>;
  byCategory(userId: string, range: DateRange, filter: ConditionSet): Promise<CategoryTotal[]>;
  /** Only buckets that have expenses; the service fills the gaps. */
  overTime(userId: string, range: DateRange, filter: ConditionSet, granularity: Granularity): Promise<PeriodTotal[]>;
  /** Only weekdays that have expenses. */
  byWeekday(userId: string, range: DateRange, filter: ConditionSet): Promise<WeekdayTotal[]>;
}

type Num = number | string; // SUM/COUNT come back from mysql2 as strings

const PERIOD_FORMAT: Record<Granularity, string> = { day: '%Y-%m-%d', month: '%Y-%m' };

export class KnexAnalyticsRepository implements AnalyticsRepository {
  constructor(private readonly db: Db) {}

  private inRange(userId: string, { from, to }: DateRange, filter: ConditionSet) {
    return this.db('expenses as e')
      .where('e.user_id', userId)
      .whereBetween('e.expense_date', [from, to])
      .modify(applyConditions, filter, 'e.');
  }

  private get sums() {
    return [this.db.raw('COALESCE(SUM(e.amount), 0) AS amount'), this.db.raw('COUNT(*) AS count')];
  }

  async totals(userId: string, range: DateRange, filter: ConditionSet) {
    const [row] = await this.inRange(userId, range, filter).select<{ amount: Num; count: Num }[]>(this.sums);
    return { amount: Number(row?.amount ?? 0), count: Number(row?.count ?? 0) };
  }

  async byCategory(userId: string, range: DateRange, filter: ConditionSet) {
    const rows = await this.inRange(userId, range, filter)
      .join('categories as c', 'c.id', 'e.category_id')
      .groupBy('c.id', 'c.name', 'c.icon', 'c.color')
      .select<{ id: string; name: string; icon: string; color: string; amount: Num; count: Num }[]>(
        'c.id',
        'c.name',
        'c.icon',
        'c.color',
        ...this.sums,
      )
      .orderBy('amount', 'desc');
    return rows.map(({ id, name, icon, color, amount, count }) => ({
      category: { id, name, icon, color },
      amount: Number(amount),
      count: Number(count),
    }));
  }

  async overTime(userId: string, range: DateRange, filter: ConditionSet, granularity: Granularity) {
    const rows = await this.inRange(userId, range, filter)
      .select<{ period: string; amount: Num; count: Num }[]>(
        this.db.raw('DATE_FORMAT(e.expense_date, ?) AS period', [PERIOD_FORMAT[granularity]]),
        ...this.sums,
      )
      .groupBy('period')
      .orderBy('period');
    return rows.map((r) => ({ period: r.period, amount: Number(r.amount), count: Number(r.count) }));
  }

  async byWeekday(userId: string, range: DateRange, filter: ConditionSet) {
    const rows = await this.inRange(userId, range, filter)
      // WEEKDAY(): 0 = Monday … 6 = Sunday
      .select<{ weekday: Num; amount: Num; count: Num }[]>(this.db.raw('WEEKDAY(e.expense_date) + 1 AS weekday'), ...this.sums)
      .groupBy('weekday');
    return rows.map((r) => ({ weekday: Number(r.weekday), amount: Number(r.amount), count: Number(r.count) }));
  }
}
