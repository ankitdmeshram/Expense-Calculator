import { randomUUID } from 'node:crypto';
import type { Knex } from 'knex';
import type { Db } from '../../db/knex.js';
import type { AccountBalanceRow, AccountRow } from './account.table.js';
import type { AccountData, AccountEntity, BalanceEntry, Flow, TimedFlowItem } from './account.types.js';

/** Every method is scoped to one user. Null/false: not found or someone else's. */
export interface AccountRepository {
  list(userId: string): Promise<AccountEntity[]>;
  findById(userId: string, id: string): Promise<AccountEntity | null>;
  /** Creates the account with its first balance, in one transaction. */
  create(userId: string, data: AccountData, opening: Omit<BalanceEntry, 'accountId'>): Promise<AccountEntity>;
  update(userId: string, id: string, data: AccountData): Promise<AccountEntity | null>;
  setArchived(userId: string, id: string, archivedAt: Date | null): Promise<boolean>;
  /** The account and every balance entered for it. */
  delete(userId: string, id: string): Promise<boolean>;
  count(userId: string): Promise<number>;
  /** Balances of the user's accounts (of one account when `accountId` is given), newest first. */
  balances(userId: string, accountId?: string): Promise<BalanceEntry[]>;
  /** Enters each balance on `asOf`, replacing one already entered for that account on that day. */
  saveBalances(entries: BalanceEntry[]): Promise<void>;
  deleteBalance(userId: string, accountId: string, asOf: string): Promise<boolean>;
  /** Every movement of money in the user's accounts (expenses paid from one, income, transfers), oldest first. */
  flows(userId: string): Promise<Flow[]>;
  /** Every movement of one account (expenses, income, transfers), newest first (same day: latest added first). */
  movementsOf(userId: string, accountId: string): Promise<TimedFlowItem[]>;
}

const isoDay = (d: Date) => d.toISOString().slice(0, 10);

const isoDate = (d: Date) => d.toISOString().slice(0, 10);

const toEntity = (r: AccountRow): AccountEntity => ({
  id: r.id,
  userId: r.user_id,
  name: r.name,
  type: r.type,
  institution: r.institution,
  includeInNetWorth: Boolean(r.include_in_net_worth),
  note: r.note,
  archivedAt: r.archived_at,
  createdAt: r.created_at,
});

const toEntry = (r: AccountBalanceRow): BalanceEntry => ({
  accountId: r.account_id,
  asOf: isoDate(r.as_of),
  balance: Number(r.balance),
  note: r.note,
  enteredAt: r.updated_at,
});

const toColumns = (d: AccountData) => ({
  name: d.name,
  type: d.type,
  institution: d.institution,
  include_in_net_worth: d.includeInNetWorth,
  note: d.note,
});

export class KnexAccountRepository implements AccountRepository {
  constructor(private readonly db: Db) {}

  async list(userId: string) {
    const rows = await this.db('accounts').where('user_id', userId).orderBy('name');
    return rows.map(toEntity);
  }

  async findById(userId: string, id: string) {
    const row = await this.db('accounts').where({ id, user_id: userId }).first();
    return row ? toEntity(row) : null;
  }

  async create(userId: string, data: AccountData, opening: Omit<BalanceEntry, 'accountId'>) {
    const id = randomUUID();
    await this.db.transaction(async (trx: Knex.Transaction) => {
      await trx('accounts').insert({ id, user_id: userId, ...toColumns(data) });
      await trx('account_balances').insert({
        id: randomUUID(),
        account_id: id,
        as_of: opening.asOf,
        balance: opening.balance,
        note: opening.note,
      });
    });
    return (await this.findById(userId, id))!;
  }

  async update(userId: string, id: string, data: AccountData) {
    const changed = await this.db('accounts').where({ id, user_id: userId }).update(toColumns(data));
    return changed ? this.findById(userId, id) : null;
  }

  async setArchived(userId: string, id: string, archivedAt: Date | null) {
    return (await this.db('accounts').where({ id, user_id: userId }).update({ archived_at: archivedAt })) > 0;
  }

  async delete(userId: string, id: string) {
    return (await this.db('accounts').where({ id, user_id: userId }).delete()) > 0;
  }

  async count(userId: string) {
    const [row] = await this.db('accounts').where('user_id', userId).count<{ n: number | string }[]>('* as n');
    return Number(row?.n ?? 0);
  }

  async balances(userId: string, accountId?: string) {
    const query = this.db('account_balances as b')
      .join('accounts as a', 'a.id', 'b.account_id')
      .where('a.user_id', userId)
      .select<AccountBalanceRow[]>('b.*')
      .orderBy([{ column: 'b.as_of', order: 'desc' }]);
    if (accountId) void query.where('b.account_id', accountId);
    return (await query).map(toEntry);
  }

  async saveBalances(entries: BalanceEntry[]) {
    if (!entries.length) return;
    await this.db('account_balances')
      .insert(
        entries.map((e) => ({
          id: randomUUID(),
          account_id: e.accountId,
          as_of: e.asOf,
          balance: e.balance,
          note: e.note,
        })),
      )
      .onConflict(['account_id', 'as_of'])
      .merge(['balance', 'note']);
  }

  async flows(userId: string) {
    const [expenses, incomes, transfers, loanMoves] = await Promise.all([
      this.db('expenses')
        .where('user_id', userId)
        .whereNotNull('account_id')
        .select<{ account_id: string; expense_date: Date; amount: string; created_at: Date }[]>(
          'account_id',
          'expense_date',
          'amount',
          'created_at',
        ),
      this.db('incomes')
        .where('user_id', userId)
        .whereNotNull('account_id')
        .select<{ account_id: string; income_date: Date; amount: string; created_at: Date }[]>(
          'account_id',
          'income_date',
          'amount',
          'created_at',
        ),
      this.db('transfers')
        .where('user_id', userId)
        .select<
          { from_account_id: string; to_account_id: string; transfer_date: Date; amount: string; created_at: Date }[]
        >('from_account_id', 'to_account_id', 'transfer_date', 'amount', 'created_at'),
      this.loanMovements(userId).select<
        { account_id: string; kind: string; movement_date: Date; amount: string; created_at: Date }[]
      >('m.account_id', 'm.kind', 'm.movement_date', 'm.amount', 'm.created_at'),
    ]);
    const flows: Flow[] = [
      ...expenses.map((e) => ({
        accountId: e.account_id,
        date: isoDay(e.expense_date),
        delta: -Number(e.amount),
        at: e.created_at,
      })),
      ...incomes.map((i) => ({
        accountId: i.account_id,
        date: isoDay(i.income_date),
        delta: Number(i.amount),
        at: i.created_at,
      })),
      ...transfers.flatMap((t) => [
        { accountId: t.from_account_id, date: isoDay(t.transfer_date), delta: -Number(t.amount), at: t.created_at },
        { accountId: t.to_account_id, date: isoDay(t.transfer_date), delta: Number(t.amount), at: t.created_at },
      ]),
      // A loan withdrawal brings money into the account; a repayment takes it out.
      ...loanMoves.map((m) => ({
        accountId: m.account_id,
        date: isoDay(m.movement_date),
        delta: (m.kind === 'withdrawal' ? 1 : -1) * Number(m.amount),
        at: m.created_at,
      })),
    ];
    return flows.sort((a, b) => a.date.localeCompare(b.date));
  }

  /** Withdrawals from and repayments into the user's flexi loans that moved one of their accounts. */
  private loanMovements(userId: string, accountId?: string) {
    const query = this.db('loan_movements as m')
      .join('loans as l', 'l.id', 'm.loan_id')
      .where('m.user_id', userId)
      .whereIn('m.kind', ['withdrawal', 'repayment'])
      .whereNotNull('m.account_id');
    if (accountId) void query.where('m.account_id', accountId);
    return query;
  }

  async movementsOf(userId: string, accountId: string) {
    const [expenses, incomes, transfers, loanMoves] = await Promise.all([
      this.db('expenses as e')
        .join('categories as c', 'c.id', 'e.category_id')
        .where({ 'e.user_id': userId, 'e.account_id': accountId })
        .orderBy([
          { column: 'e.expense_date', order: 'desc' },
          { column: 'e.created_at', order: 'desc' },
        ])
        .select<
          { id: string; title: string; amount: string; expense_date: Date; category: string; created_at: Date }[]
        >('e.id', 'e.title', 'e.amount', 'e.expense_date', 'c.name as category', 'e.created_at'),
      this.db('incomes')
        .where({ user_id: userId, account_id: accountId })
        .select<{ id: string; title: string; amount: string; income_date: Date; source: string; created_at: Date }[]>(
          'id',
          'title',
          'amount',
          'income_date',
          'source',
          'created_at',
        ),
      this.db('transfers as t')
        .join('accounts as fa', 'fa.id', 't.from_account_id')
        .join('accounts as ta', 'ta.id', 't.to_account_id')
        .where('t.user_id', userId)
        .where((w) => w.where('t.from_account_id', accountId).orWhere('t.to_account_id', accountId))
        .orderBy([
          { column: 't.transfer_date', order: 'desc' },
          { column: 't.created_at', order: 'desc' },
        ])
        .select<
          {
            id: string;
            from_account_id: string;
            from_name: string;
            to_name: string;
            amount: string;
            transfer_date: Date;
            note: string | null;
            created_at: Date;
          }[]
        >(
          't.id',
          't.from_account_id',
          'fa.name as from_name',
          'ta.name as to_name',
          't.amount',
          't.transfer_date',
          't.note',
          't.created_at',
        ),
      this.loanMovements(userId, accountId).select<
        {
          id: string;
          kind: 'withdrawal' | 'repayment';
          amount: string;
          movement_date: Date;
          note: string | null;
          loan_name: string;
          created_at: Date;
        }[]
      >('m.id', 'm.kind', 'm.amount', 'm.movement_date', 'm.note', 'l.name as loan_name', 'm.created_at'),
    ]);
    const items: TimedFlowItem[] = [
      ...expenses.map((e) => ({
        kind: 'expense' as const,
        id: e.id,
        date: isoDay(e.expense_date),
        title: e.title,
        amount: Number(e.amount),
        detail: e.category,
        at: e.created_at,
      })),
      ...incomes.map((i) => ({
        kind: 'income' as const,
        id: i.id,
        date: isoDay(i.income_date),
        title: i.title,
        amount: Number(i.amount),
        detail: i.source,
        at: i.created_at,
      })),
      ...transfers.map((t) => {
        const out = t.from_account_id === accountId;
        return {
          kind: out ? ('transfer_out' as const) : ('transfer_in' as const),
          id: t.id,
          date: isoDay(t.transfer_date),
          title: out ? t.to_name : t.from_name,
          amount: Number(t.amount),
          detail: t.note,
          at: t.created_at,
        };
      }),
      ...loanMoves.map((m) => ({
        kind: m.kind === 'withdrawal' ? ('loan_withdrawal' as const) : ('loan_repayment' as const),
        id: m.id,
        date: isoDay(m.movement_date),
        title: m.loan_name,
        amount: Number(m.amount),
        detail: m.note,
        at: m.created_at,
      })),
    ];
    return items.sort((a, b) => b.date.localeCompare(a.date) || b.at.getTime() - a.at.getTime());
  }

  async deleteBalance(userId: string, accountId: string, asOf: string) {
    const owned = this.db('accounts').select('id').where({ id: accountId, user_id: userId });
    const removed = await this.db('account_balances')
      .whereIn('account_id', owned)
      .whereRaw('as_of = ?', [asOf]) // DATE vs 'YYYY-MM-DD': an exact calendar-day match
      .delete();
    return removed > 0;
  }
}
