import { randomUUID } from 'node:crypto';
import type { Knex } from 'knex';
import type { Db } from '../../db/knex.js';
import type { AccountType } from '../accounts/account.table.js';
import type { SubscriptionRow } from './subscription.table.js';
import type { SubscriptionData, SubscriptionEntity, SubscriptionStatus } from './subscription.types.js';

/** What gets stored besides the editable fields. */
export interface SubscriptionSchedule {
  billingDay: number;
  startDate: string;
}

/** The expense written when a bill is paid. */
export interface BillPayment {
  title: string;
  amount: number;
  categoryId: string;
  date: string;
  accountId: string | null;
  note: string | null;
}

/** Every method is scoped to one user. Null/false: not found or someone else's. */
export interface SubscriptionRepository {
  list(userId: string): Promise<SubscriptionEntity[]>;
  findById(userId: string, id: string): Promise<SubscriptionEntity | null>;
  create(userId: string, data: SubscriptionData, schedule: SubscriptionSchedule): Promise<SubscriptionEntity>;
  update(
    userId: string,
    id: string,
    data: SubscriptionData,
    schedule: SubscriptionSchedule,
  ): Promise<SubscriptionEntity | null>;
  setStatus(userId: string, id: string, status: SubscriptionStatus): Promise<SubscriptionEntity | null>;
  delete(userId: string, id: string): Promise<boolean>;
  /**
   * Moves the next bill from `due` to `next`, but only if it is still `due` (so the same bill is never
   * handled twice). With `payment`, also records the expense that paid `due`, in the same transaction.
   * Returns null if the bill was already handled, otherwise the new expense's id (null when skipping).
   */
  advance(
    userId: string,
    id: string,
    due: string,
    next: string,
    payment?: BillPayment,
  ): Promise<{ expenseId: string | null } | null>;
  /**
   * Moves the next bill back from `current` to `previous` (if it is still `current`) and deletes the
   * expense that paid `previous`, if any. Returns null if it moved meanwhile, else whether an expense went.
   */
  rewind(userId: string, id: string, current: string, previous: string): Promise<{ removedExpense: boolean } | null>;
}

type Row = SubscriptionRow & {
  category_name: string;
  category_icon: string;
  category_color: string;
  paid_count: number | string | null;
  total_paid: number | string | null;
  account_name: string | null;
  account_type: AccountType | null;
};

const isoDate = (d: Date) => d.toISOString().slice(0, 10);

const toEntity = (r: Row): SubscriptionEntity => ({
  id: r.id,
  userId: r.user_id,
  name: r.name,
  amount: Number(r.amount),
  category: { id: r.category_id, name: r.category_name, icon: r.category_icon, color: r.category_color },
  intervalMonths: r.interval_months,
  billingDay: r.billing_day,
  startDate: isoDate(r.start_date),
  nextDueDate: isoDate(r.next_due_date),
  status: r.status,
  note: r.note,
  account: r.account_id ? { id: r.account_id, name: r.account_name!, type: r.account_type! } : null,
  paidCount: Number(r.paid_count ?? 0),
  totalPaid: Number(r.total_paid ?? 0),
  createdAt: r.created_at,
});

const toColumns = (d: SubscriptionData, s: SubscriptionSchedule) => ({
  name: d.name,
  amount: d.amount,
  category_id: d.categoryId,
  interval_months: d.intervalMonths,
  billing_day: s.billingDay,
  start_date: s.startDate,
  next_due_date: d.nextDueDate,
  account_id: d.accountId,
  note: d.note,
});

export class KnexSubscriptionRepository implements SubscriptionRepository {
  constructor(private readonly db: Db) {}

  /** Subscriptions with their category and what has been paid through the app. */
  private withDetails(userId: string) {
    const paid = this.db('expenses')
      .where('user_id', userId)
      .whereNotNull('subscription_id')
      .groupBy('subscription_id')
      .select('subscription_id', this.db.raw('COUNT(*) AS paid_count'), this.db.raw('SUM(amount) AS total_paid'))
      .as('p');
    return this.db('subscriptions as s')
      .join('categories as c', 'c.id', 's.category_id')
      .leftJoin(paid, 'p.subscription_id', 's.id')
      .leftJoin('accounts as a', 'a.id', 's.account_id')
      .where('s.user_id', userId)
      .select<Row[]>(
        's.*',
        'c.name as category_name',
        'c.icon as category_icon',
        'c.color as category_color',
        'p.paid_count',
        'p.total_paid',
        'a.name as account_name',
        'a.type as account_type',
      );
  }

  async list(userId: string) {
    const rows = await this.withDetails(userId)
      // Active first (soonest bill first), then paused, then cancelled.
      .orderByRaw("FIELD(s.status, 'active', 'paused', 'cancelled')")
      .orderBy([{ column: 's.next_due_date' }, { column: 's.name' }]);
    return rows.map(toEntity);
  }

  async findById(userId: string, id: string) {
    const [row] = await this.withDetails(userId).where('s.id', id);
    return row ? toEntity(row) : null;
  }

  async create(userId: string, data: SubscriptionData, schedule: SubscriptionSchedule) {
    const id = randomUUID();
    await this.db('subscriptions').insert({ id, user_id: userId, ...toColumns(data, schedule) });
    return (await this.findById(userId, id))!;
  }

  async update(userId: string, id: string, data: SubscriptionData, schedule: SubscriptionSchedule) {
    const changed = await this.db('subscriptions').where({ id, user_id: userId }).update(toColumns(data, schedule));
    return changed ? this.findById(userId, id) : null;
  }

  async setStatus(userId: string, id: string, status: SubscriptionStatus) {
    const changed = await this.db('subscriptions').where({ id, user_id: userId }).update({ status });
    return changed ? this.findById(userId, id) : null;
  }

  async delete(userId: string, id: string) {
    return (await this.db('subscriptions').where({ id, user_id: userId }).delete()) > 0;
  }

  async advance(userId: string, id: string, due: string, next: string, payment?: BillPayment) {
    return this.db.transaction(async (trx: Knex.Transaction) => {
      const moved = await trx('subscriptions')
        .where({ id, user_id: userId })
        .whereRaw('next_due_date = ?', [due]) // DATE vs 'YYYY-MM-DD': an exact calendar-day match
        .update({ next_due_date: next });
      if (!moved) return null;
      if (!payment) return { expenseId: null };
      const expenseId = randomUUID();
      await trx('expenses').insert({
        id: expenseId,
        user_id: userId,
        title: payment.title,
        amount: payment.amount,
        category_id: payment.categoryId,
        expense_date: payment.date,
        note: payment.note,
        account_id: payment.accountId,
        subscription_id: id,
        due_date: due,
      });
      return { expenseId };
    });
  }

  async rewind(userId: string, id: string, current: string, previous: string) {
    return this.db.transaction(async (trx: Knex.Transaction) => {
      const moved = await trx('subscriptions')
        .where({ id, user_id: userId })
        .whereRaw('next_due_date = ?', [current])
        .update({ next_due_date: previous });
      if (!moved) return null;
      const removed = await trx('expenses')
        .where({ user_id: userId, subscription_id: id })
        .whereRaw('due_date = ?', [previous])
        .delete();
      return { removedExpense: removed > 0 };
    });
  }
}
