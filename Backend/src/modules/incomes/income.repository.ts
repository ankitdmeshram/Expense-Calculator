import { randomUUID } from 'node:crypto';
import type { Knex } from 'knex';
import type { Db } from '../../db/knex.js';
import type { Paginated } from '../../shared/types/pagination.js';
import type { AccountType } from '../accounts/account.table.js';
import type { IncomeRow } from './income.table.js';
import type {
  IncomeData,
  IncomeEntity,
  IncomeFilters,
  IncomeSource,
  IncomeTotals,
  ListIncomesParams,
} from './income.types.js';

/** Every method is scoped to one user. Null/false: not found or someone else's. */
export interface IncomeRepository {
  list(userId: string, params: ListIncomesParams): Promise<Paginated<IncomeEntity>>;
  findById(userId: string, id: string): Promise<IncomeEntity | null>;
  create(userId: string, data: IncomeData): Promise<IncomeEntity>;
  update(userId: string, id: string, data: IncomeData): Promise<IncomeEntity | null>;
  delete(userId: string, id: string): Promise<boolean>;
  /** Totals per source over `filters` (dates included), biggest first. */
  bySource(userId: string, filters: IncomeFilters): Promise<(IncomeTotals & { source: IncomeSource })[]>;
}

type Row = IncomeRow & { account_name: string | null; account_type: AccountType | null };

const toEntity = (r: Row): IncomeEntity => ({
  id: r.id,
  userId: r.user_id,
  title: r.title,
  amount: Number(r.amount),
  source: r.source,
  date: r.income_date.toISOString().slice(0, 10),
  account: r.account_id ? { id: r.account_id, name: r.account_name!, type: r.account_type! } : null,
  note: r.note,
  createdAt: r.created_at,
});

const toColumns = (d: IncomeData) => ({
  title: d.title,
  amount: d.amount,
  source: d.source,
  income_date: d.date,
  account_id: d.accountId,
  note: d.note,
});

function applyFilters(q: Knex.QueryBuilder, { source, accountId, from, to }: IncomeFilters) {
  if (source) q.where('i.source', source);
  if (accountId) q.where('i.account_id', accountId);
  if (from) q.where('i.income_date', '>=', from);
  if (to) q.where('i.income_date', '<=', to);
}

export class KnexIncomeRepository implements IncomeRepository {
  constructor(private readonly db: Db) {}

  private withAccount(userId: string) {
    return this.db('incomes as i')
      .leftJoin('accounts as a', 'a.id', 'i.account_id')
      .where('i.user_id', userId)
      .select<Row[]>('i.*', 'a.name as account_name', 'a.type as account_type');
  }

  async list(userId: string, { page, pageSize, ...filters }: ListIncomesParams) {
    const [rows, countRow] = await Promise.all([
      this.withAccount(userId)
        .modify(applyFilters, filters)
        .orderBy([
          { column: 'i.income_date', order: 'desc' },
          { column: 'i.created_at', order: 'desc' },
        ])
        .limit(pageSize)
        .offset((page - 1) * pageSize),
      this.db('incomes as i')
        .where('i.user_id', userId)
        .modify(applyFilters, filters)
        .count<{ total: number | string }>({ total: '*' })
        .first(),
    ]);
    return { items: rows.map(toEntity), total: Number(countRow?.total ?? 0), page, pageSize };
  }

  async findById(userId: string, id: string) {
    const [row] = await this.withAccount(userId).where('i.id', id);
    return row ? toEntity(row) : null;
  }

  async create(userId: string, data: IncomeData) {
    const id = randomUUID();
    await this.db('incomes').insert({ id, user_id: userId, ...toColumns(data) });
    return (await this.findById(userId, id))!;
  }

  async update(userId: string, id: string, data: IncomeData) {
    const own = await this.db('incomes').where({ id, user_id: userId }).first('id');
    if (!own) return null;
    await this.db('incomes').where({ id, user_id: userId }).update(toColumns(data));
    return this.findById(userId, id);
  }

  async delete(userId: string, id: string) {
    return (await this.db('incomes').where({ id, user_id: userId }).delete()) > 0;
  }

  async bySource(userId: string, filters: IncomeFilters) {
    const rows = await this.db('incomes as i')
      .where('i.user_id', userId)
      .modify(applyFilters, filters)
      .groupBy('i.source')
      .select<{ source: IncomeSource; amount: string; count: number | string }[]>(
        'i.source',
        this.db.raw('SUM(i.amount) AS amount'),
        this.db.raw('COUNT(*) AS count'),
      )
      .orderBy('amount', 'desc');
    return rows.map((r) => ({ source: r.source, amount: Number(r.amount), count: Number(r.count) }));
  }
}
