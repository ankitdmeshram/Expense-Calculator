import { randomUUID } from 'node:crypto';
import type { Knex } from 'knex';
import type { Db } from '../../db/knex.js';
import type { AccountType } from '../accounts/account.table.js';
import type { LoanRow } from './loan.table.js';
import type { LoanData, LoanEntity } from './loan.types.js';

/** What gets stored besides the editable fields: the EMI day and where tracking stands. */
export interface LoanSchedule {
  emiDay: number;
  startDate: string;
  nextDueDate: string;
}

/** The expense written when an EMI is paid. */
export interface EmiPayment {
  title: string;
  amount: number;
  categoryId: string;
  date: string;
  accountId: string | null;
  note: string | null;
}

/** Every method is scoped to one user. Null/false: not found or someone else's. */
export interface LoanRepository {
  list(userId: string): Promise<LoanEntity[]>;
  findById(userId: string, id: string): Promise<LoanEntity | null>;
  create(userId: string, data: LoanData, schedule: LoanSchedule): Promise<LoanEntity>;
  update(userId: string, id: string, data: LoanData, schedule: LoanSchedule): Promise<LoanEntity | null>;
  delete(userId: string, id: string): Promise<boolean>;
  /**
   * Records the expense that paid the EMI due on `due` and moves on to `next`, in one transaction, but only
   * if the next EMI is still `due` (so the same EMI is never paid twice). Null if it was already paid.
   */
  advance(userId: string, id: string, due: string, next: string, payment: EmiPayment): Promise<string | null>;
  /**
   * Moves the next EMI back from `current` to `previous` (if it is still `current`) and deletes the expense
   * that paid `previous`, if any. Returns null if it moved meanwhile, else whether an expense went.
   */
  rewind(userId: string, id: string, current: string, previous: string): Promise<{ removedExpense: boolean } | null>;
}

type Row = LoanRow & {
  category_name: string;
  category_icon: string;
  category_color: string;
  paid_count: number | string | null;
  total_paid: number | string | null;
  account_name: string | null;
  account_type: AccountType | null;
};

const isoDate = (d: Date) => d.toISOString().slice(0, 10);

const toEntity = (r: Row): LoanEntity => ({
  id: r.id,
  userId: r.user_id,
  name: r.name,
  type: r.type,
  principal: Number(r.principal),
  disbursedAmount: r.disbursed_amount === null ? null : Number(r.disbursed_amount),
  annualRate: Number(r.annual_rate),
  tenureMonths: r.tenure_months,
  emi: Number(r.emi),
  category: { id: r.category_id, name: r.category_name, icon: r.category_icon, color: r.category_color },
  firstEmiDate: isoDate(r.first_emi_date),
  emiDay: r.emi_day,
  startDate: isoDate(r.start_date),
  nextDueDate: isoDate(r.next_due_date),
  note: r.note,
  account: r.account_id ? { id: r.account_id, name: r.account_name!, type: r.account_type! } : null,
  paidCount: Number(r.paid_count ?? 0),
  totalPaid: Number(r.total_paid ?? 0),
  createdAt: r.created_at,
});

const toColumns = (d: LoanData, s: LoanSchedule) => ({
  name: d.name,
  type: d.type,
  principal: d.principal,
  disbursed_amount: d.disbursedAmount,
  annual_rate: d.annualRate,
  tenure_months: d.tenureMonths,
  emi: d.emi,
  category_id: d.categoryId,
  first_emi_date: d.firstEmiDate,
  emi_day: s.emiDay,
  start_date: s.startDate,
  next_due_date: s.nextDueDate,
  account_id: d.accountId,
  note: d.note,
});

export class KnexLoanRepository implements LoanRepository {
  constructor(private readonly db: Db) {}

  /** Loans with their category and what has been paid through the app. */
  private withDetails(userId: string) {
    const paid = this.db('expenses')
      .where('user_id', userId)
      .whereNotNull('loan_id')
      .groupBy('loan_id')
      .select('loan_id', this.db.raw('COUNT(*) AS paid_count'), this.db.raw('SUM(amount) AS total_paid'))
      .as('p');
    return this.db('loans as l')
      .join('categories as c', 'c.id', 'l.category_id')
      .leftJoin(paid, 'p.loan_id', 'l.id')
      .leftJoin('accounts as a', 'a.id', 'l.account_id')
      .where('l.user_id', userId)
      .select<Row[]>(
        'l.*',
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
    const rows = await this.withDetails(userId).orderBy([{ column: 'l.next_due_date' }, { column: 'l.name' }]);
    return rows.map(toEntity);
  }

  async findById(userId: string, id: string) {
    const [row] = await this.withDetails(userId).where('l.id', id);
    return row ? toEntity(row) : null;
  }

  async create(userId: string, data: LoanData, schedule: LoanSchedule) {
    const id = randomUUID();
    await this.db('loans').insert({ id, user_id: userId, ...toColumns(data, schedule) });
    return (await this.findById(userId, id))!;
  }

  async update(userId: string, id: string, data: LoanData, schedule: LoanSchedule) {
    const changed = await this.db('loans').where({ id, user_id: userId }).update(toColumns(data, schedule));
    return changed ? this.findById(userId, id) : null;
  }

  async delete(userId: string, id: string) {
    return (await this.db('loans').where({ id, user_id: userId }).delete()) > 0;
  }

  async advance(userId: string, id: string, due: string, next: string, payment: EmiPayment) {
    return this.db.transaction(async (trx: Knex.Transaction) => {
      const moved = await trx('loans')
        .where({ id, user_id: userId })
        .whereRaw('next_due_date = ?', [due]) // DATE vs 'YYYY-MM-DD': an exact calendar-day match
        .update({ next_due_date: next });
      if (!moved) return null;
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
        loan_id: id,
        due_date: due,
      });
      return expenseId;
    });
  }

  async rewind(userId: string, id: string, current: string, previous: string) {
    return this.db.transaction(async (trx: Knex.Transaction) => {
      const moved = await trx('loans')
        .where({ id, user_id: userId })
        .whereRaw('next_due_date = ?', [current])
        .update({ next_due_date: previous });
      if (!moved) return null;
      const removed = await trx('expenses')
        .where({ user_id: userId, loan_id: id })
        .whereRaw('due_date = ?', [previous])
        .delete();
      return { removedExpense: removed > 0 };
    });
  }
}
