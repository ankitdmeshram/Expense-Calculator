import { randomUUID } from 'node:crypto';
import type { Knex } from 'knex';
import type { Db } from '../../db/knex.js';
import type { AccountType } from '../accounts/account.table.js';
import type { LoanMovement } from './flexi.js';
import type { LoanMovementRow, LoanRow } from './loan.table.js';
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

/** A flexi loan's outstanding when tracking started (its 'opening' movement). */
export interface Opening {
  amount: number;
  date: string;
}

/** A withdrawal or repayment of a flexi loan. */
export interface NewMovement {
  kind: 'withdrawal' | 'repayment';
  amount: number;
  date: string;
  accountId: string | null;
  note: string | null;
}

/** Every method is scoped to one user. Null/false: not found or someone else's. */
export interface LoanRepository {
  list(userId: string): Promise<LoanEntity[]>;
  findById(userId: string, id: string): Promise<LoanEntity | null>;
  /** `opening`: a flexi loan's outstanding when tracking started (written as its 'opening' movement). */
  create(userId: string, data: LoanData, schedule: LoanSchedule, opening: Opening | null): Promise<LoanEntity>;
  update(
    userId: string,
    id: string,
    data: LoanData,
    schedule: LoanSchedule,
    opening: Opening | null,
  ): Promise<LoanEntity | null>;
  delete(userId: string, id: string): Promise<boolean>;
  /**
   * Records the expense that paid the EMI due on `due` and moves on to `next`, in one transaction, but only
   * if the next EMI is still `due` (so the same EMI is never paid twice). Null if it was already paid; '' if
   * there was nothing to pay (`payment` null: a flexi due of 0). `principal`: the part of a flexi due that
   * lowered the outstanding.
   */
  advance(
    userId: string,
    id: string,
    due: string,
    next: string,
    payment: EmiPayment | null,
    principal?: number,
  ): Promise<string | null>;
  /**
   * Moves the next EMI back from `current` to `previous` (if it is still `current`) and deletes the expense
   * that paid `previous` (and a flexi due's principal), if any. Null if it moved meanwhile, else whether an
   * expense went.
   */
  rewind(userId: string, id: string, current: string, previous: string): Promise<{ removedExpense: boolean } | null>;
  /** A withdrawal or repayment of a flexi loan. Returns its id. */
  addMovement(userId: string, loanId: string, movement: NewMovement): Promise<string>;
  /** Deletes a withdrawal or repayment (never the opening amount or a due's principal). */
  deleteMovement(userId: string, loanId: string, movementId: string): Promise<boolean>;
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

const toMovement = (r: LoanMovementRow): LoanMovement => ({
  id: r.id,
  kind: r.kind,
  amount: Number(r.amount),
  date: isoDate(r.movement_date),
  accountId: r.account_id,
  dueDate: r.due_date ? isoDate(r.due_date) : null,
  note: r.note,
  createdAt: r.created_at,
});

const toEntity = (r: Row): LoanEntity => ({
  id: r.id,
  userId: r.user_id,
  name: r.name,
  type: r.type,
  kind: r.kind,
  principal: Number(r.principal),
  disbursedAmount: r.disbursed_amount === null ? null : Number(r.disbursed_amount),
  annualRate: Number(r.annual_rate),
  tenureMonths: r.tenure_months,
  interestOnlyMonths: r.interest_only_months,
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
  movements: [],
  createdAt: r.created_at,
});

const toColumns = (d: LoanData, s: LoanSchedule) => ({
  name: d.name,
  type: d.type,
  kind: d.kind,
  principal: d.principal,
  disbursed_amount: d.disbursedAmount,
  annual_rate: d.annualRate,
  tenure_months: d.tenureMonths,
  interest_only_months: d.interestOnlyMonths,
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

  /** The loans with their movements (flexi ones have some), oldest first. */
  private async withMovements(userId: string, rows: Row[]) {
    const loans = rows.map(toEntity);
    const flexi = loans.filter((l) => l.kind === 'flexi').map((l) => l.id);
    if (!flexi.length) return loans;
    const movements = await this.db('loan_movements')
      .where('user_id', userId)
      .whereIn('loan_id', flexi)
      .orderBy([{ column: 'movement_date' }, { column: 'created_at' }]);
    for (const loan of loans) {
      loan.movements = movements.filter((m) => m.loan_id === loan.id).map(toMovement);
    }
    return loans;
  }

  async list(userId: string) {
    const rows = await this.withDetails(userId).orderBy([{ column: 'l.next_due_date' }, { column: 'l.name' }]);
    return this.withMovements(userId, rows);
  }

  async findById(userId: string, id: string) {
    const rows = await this.withDetails(userId).where('l.id', id);
    return (await this.withMovements(userId, rows))[0] ?? null;
  }

  /** Writes the loan's 'opening' movement (replacing one there), or removes it when `opening` is null. */
  private async saveOpening(trx: Knex.Transaction, userId: string, loanId: string, opening: Opening | null) {
    await trx('loan_movements').where({ loan_id: loanId, kind: 'opening' }).delete();
    if (opening) {
      await trx('loan_movements').insert({
        id: randomUUID(),
        user_id: userId,
        loan_id: loanId,
        kind: 'opening',
        amount: opening.amount,
        movement_date: opening.date,
        account_id: null,
        due_date: null,
        note: null,
      });
    }
  }

  async create(userId: string, data: LoanData, schedule: LoanSchedule, opening: Opening | null) {
    const id = randomUUID();
    await this.db.transaction(async (trx: Knex.Transaction) => {
      await trx('loans').insert({ id, user_id: userId, ...toColumns(data, schedule) });
      await this.saveOpening(trx, userId, id, opening);
    });
    return (await this.findById(userId, id))!;
  }

  async update(userId: string, id: string, data: LoanData, schedule: LoanSchedule, opening: Opening | null) {
    const changed = await this.db.transaction(async (trx: Knex.Transaction) => {
      const n = await trx('loans').where({ id, user_id: userId }).update(toColumns(data, schedule));
      if (n) await this.saveOpening(trx, userId, id, opening);
      return n;
    });
    return changed ? this.findById(userId, id) : null;
  }

  async addMovement(userId: string, loanId: string, m: NewMovement) {
    const id = randomUUID();
    await this.db('loan_movements').insert({
      id,
      user_id: userId,
      loan_id: loanId,
      kind: m.kind,
      amount: m.amount,
      movement_date: m.date,
      account_id: m.accountId,
      due_date: null,
      note: m.note,
    });
    return id;
  }

  async deleteMovement(userId: string, loanId: string, movementId: string) {
    const removed = await this.db('loan_movements')
      .where({ id: movementId, loan_id: loanId, user_id: userId })
      .whereIn('kind', ['withdrawal', 'repayment'])
      .delete();
    return removed > 0;
  }

  async delete(userId: string, id: string) {
    return (await this.db('loans').where({ id, user_id: userId }).delete()) > 0;
  }

  async advance(userId: string, id: string, due: string, next: string, payment: EmiPayment | null, principal = 0) {
    return this.db.transaction(async (trx: Knex.Transaction) => {
      const moved = await trx('loans')
        .where({ id, user_id: userId })
        .whereRaw('next_due_date = ?', [due]) // DATE vs 'YYYY-MM-DD': an exact calendar-day match
        .update({ next_due_date: next });
      if (!moved) return null;
      if (principal > 0) {
        await trx('loan_movements').insert({
          id: randomUUID(),
          user_id: userId,
          loan_id: id,
          kind: 'principal',
          amount: principal,
          movement_date: due,
          account_id: null, // the expense moves the account
          due_date: due,
          note: null,
        });
      }
      if (!payment) return '';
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
      await trx('loan_movements').where({ user_id: userId, loan_id: id }).whereRaw('due_date = ?', [previous]).delete();
      const removed = await trx('expenses')
        .where({ user_id: userId, loan_id: id })
        .whereRaw('due_date = ?', [previous])
        .delete();
      return { removedExpense: removed > 0 };
    });
  }
}
