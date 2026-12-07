import { randomUUID } from 'node:crypto';
import type { Knex } from 'knex';
import type { Db } from '../../db/knex.js';
import type { AccountBalanceRow, AccountRow } from './account.table.js';
import type { AccountData, AccountEntity, BalanceEntry } from './account.types.js';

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
}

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

  async deleteBalance(userId: string, accountId: string, asOf: string) {
    const owned = this.db('accounts').select('id').where({ id: accountId, user_id: userId });
    const removed = await this.db('account_balances')
      .whereIn('account_id', owned)
      .whereRaw('as_of = ?', [asOf]) // DATE vs 'YYYY-MM-DD': an exact calendar-day match
      .delete();
    return removed > 0;
  }
}
