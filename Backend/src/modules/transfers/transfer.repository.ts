import { randomUUID } from 'node:crypto';
import type { Knex } from 'knex';
import type { Db } from '../../db/knex.js';
import type { Paginated } from '../../shared/types/pagination.js';
import type { AccountType } from '../accounts/account.table.js';
import type { TransferRow } from './transfer.table.js';
import type { ListTransfersParams, TransferData, TransferEntity } from './transfer.types.js';

/** Every method is scoped to one user. Null/false: not found or someone else's. */
export interface TransferRepository {
  list(userId: string, params: ListTransfersParams): Promise<Paginated<TransferEntity>>;
  findById(userId: string, id: string): Promise<TransferEntity | null>;
  create(userId: string, data: TransferData): Promise<TransferEntity>;
  update(userId: string, id: string, data: TransferData): Promise<TransferEntity | null>;
  delete(userId: string, id: string): Promise<boolean>;
}

type Row = TransferRow & {
  from_name: string;
  from_type: AccountType;
  to_name: string;
  to_type: AccountType;
};

const toEntity = (r: Row): TransferEntity => ({
  id: r.id,
  userId: r.user_id,
  from: { id: r.from_account_id, name: r.from_name, type: r.from_type },
  to: { id: r.to_account_id, name: r.to_name, type: r.to_type },
  amount: Number(r.amount),
  date: r.transfer_date.toISOString().slice(0, 10),
  note: r.note,
  createdAt: r.created_at,
});

const toColumns = (d: TransferData) => ({
  from_account_id: d.fromAccountId,
  to_account_id: d.toAccountId,
  amount: d.amount,
  transfer_date: d.date,
  note: d.note,
});

function applyFilters(q: Knex.QueryBuilder, { accountId, from, to }: Omit<ListTransfersParams, 'page' | 'pageSize'>) {
  if (accountId) q.where((w) => w.where('t.from_account_id', accountId).orWhere('t.to_account_id', accountId));
  if (from) q.where('t.transfer_date', '>=', from);
  if (to) q.where('t.transfer_date', '<=', to);
}

export class KnexTransferRepository implements TransferRepository {
  constructor(private readonly db: Db) {}

  private withAccounts(userId: string) {
    return this.db('transfers as t')
      .join('accounts as fa', 'fa.id', 't.from_account_id')
      .join('accounts as ta', 'ta.id', 't.to_account_id')
      .where('t.user_id', userId)
      .select<Row[]>('t.*', 'fa.name as from_name', 'fa.type as from_type', 'ta.name as to_name', 'ta.type as to_type');
  }

  async list(userId: string, { page, pageSize, ...filters }: ListTransfersParams) {
    const [rows, countRow] = await Promise.all([
      this.withAccounts(userId)
        .modify(applyFilters, filters)
        .orderBy([
          { column: 't.transfer_date', order: 'desc' },
          { column: 't.created_at', order: 'desc' },
        ])
        .limit(pageSize)
        .offset((page - 1) * pageSize),
      this.db('transfers as t')
        .where('t.user_id', userId)
        .modify(applyFilters, filters)
        .count<{ total: number | string }>({ total: '*' })
        .first(),
    ]);
    return { items: rows.map(toEntity), total: Number(countRow?.total ?? 0), page, pageSize };
  }

  async findById(userId: string, id: string) {
    const [row] = await this.withAccounts(userId).where('t.id', id);
    return row ? toEntity(row) : null;
  }

  async create(userId: string, data: TransferData) {
    const id = randomUUID();
    await this.db('transfers').insert({ id, user_id: userId, ...toColumns(data) });
    return (await this.findById(userId, id))!;
  }

  async update(userId: string, id: string, data: TransferData) {
    const own = await this.db('transfers').where({ id, user_id: userId }).first('id');
    if (!own) return null;
    await this.db('transfers').where({ id, user_id: userId }).update(toColumns(data));
    return this.findById(userId, id);
  }

  async delete(userId: string, id: string) {
    return (await this.db('transfers').where({ id, user_id: userId }).delete()) > 0;
  }
}
