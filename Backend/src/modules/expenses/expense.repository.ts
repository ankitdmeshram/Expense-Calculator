import { randomUUID } from 'node:crypto';
import type { Knex } from 'knex';
import type { Db } from '../../db/knex.js';
import type { Paginated } from '../../shared/types/pagination.js';
import { applyConditions } from './expense.conditions.js';
import type { AccountType } from '../accounts/account.table.js';
import type { ExpenseRow } from './expense.table.js';
import type { ExpenseData, ExpenseEntity, ListExpensesParams } from './expense.types.js';

/** Every method is scoped to one user: a user can never read or change another's expenses. */
export interface ExpenseRepository {
  create(userId: string, data: ExpenseData): Promise<ExpenseEntity>;
  findById(userId: string, id: string): Promise<ExpenseEntity | null>;
  list(userId: string, params: ListExpensesParams): Promise<Paginated<ExpenseEntity>>;
  /** Null when the expense doesn't exist or belongs to someone else. */
  update(userId: string, id: string, data: ExpenseData): Promise<ExpenseEntity | null>;
  /** False when the expense doesn't exist or belongs to someone else. */
  delete(userId: string, id: string): Promise<boolean>;
}

/** An expense row joined with the few category columns the API embeds. */
type ExpenseWithCategoryRow = Omit<ExpenseRow, 'updated_at'> & {
  category_name: string;
  category_icon: string;
  category_color: string;
  account_name: string | null;
  account_type: AccountType | null;
};

const COLUMNS = [
  'e.id',
  'e.user_id',
  'e.title',
  'e.amount',
  'e.category_id',
  'e.expense_date',
  'e.note',
  'e.created_at',
  'c.name as category_name',
  'c.icon as category_icon',
  'c.color as category_color',
  'e.account_id',
  'a.name as account_name',
  'a.type as account_type',
];

const toEntity = (row: ExpenseWithCategoryRow): ExpenseEntity => ({
  id: row.id,
  userId: row.user_id,
  title: row.title,
  amount: Number(row.amount),
  category: { id: row.category_id, name: row.category_name, icon: row.category_icon, color: row.category_color },
  date: row.expense_date.toISOString().slice(0, 10),
  note: row.note,
  account:
    row.account_id && row.account_name && row.account_type
      ? { id: row.account_id, name: row.account_name, type: row.account_type }
      : null,
  createdAt: row.created_at,
});

type ListFilters = Omit<ListExpensesParams, 'page' | 'pageSize'>;

/** The list filters, for the page query (`prefix` 'e.') and the count query (no alias). */
function applyFilters(
  q: Knex.QueryBuilder,
  { categoryId, accountId, from, to, where = [], match = 'all' }: ListFilters,
  prefix: string,
) {
  if (categoryId) q.where(`${prefix}category_id`, categoryId);
  if (accountId) q.where(`${prefix}account_id`, accountId);
  if (from) q.where(`${prefix}expense_date`, '>=', from);
  if (to) q.where(`${prefix}expense_date`, '<=', to);
  applyConditions(q, { conditions: where, match }, prefix);
}

export class KnexExpenseRepository implements ExpenseRepository {
  constructor(private readonly db: Db) {}

  /** The user's expenses, each joined with its category. */
  private withCategory(userId: string) {
    return this.db('expenses as e')
      .join('categories as c', 'c.id', 'e.category_id')
      .leftJoin('accounts as a', 'a.id', 'e.account_id')
      .where('e.user_id', userId)
      .select<ExpenseWithCategoryRow[]>(COLUMNS);
  }

  async create(userId: string, { title, amount, categoryId, date, note, accountId }: ExpenseData) {
    const id = randomUUID();
    await this.db('expenses').insert({
      id,
      user_id: userId,
      title,
      amount,
      category_id: categoryId,
      expense_date: date,
      note,
      account_id: accountId,
    });
    const expense = await this.findById(userId, id);
    if (!expense) throw new Error(`Expense ${id} not found after insert`);
    return expense;
  }

  async findById(userId: string, id: string) {
    const [row] = await this.withCategory(userId).where('e.id', id);
    return row ? toEntity(row) : null;
  }

  async list(userId: string, { page, pageSize, ...filters }: ListExpensesParams) {
    const [rows, countRow] = await Promise.all([
      this.withCategory(userId)
        .modify(applyFilters, filters, 'e.')
        .orderBy([
          { column: 'e.expense_date', order: 'desc' },
          { column: 'e.created_at', order: 'desc' },
        ])
        .limit(pageSize)
        .offset((page - 1) * pageSize),
      this.db('expenses')
        .where({ user_id: userId })
        .modify(applyFilters, filters, '')
        .count<{ total: number | string }>({ total: '*' })
        .first(),
    ]);

    return { items: rows.map(toEntity), total: Number(countRow?.total ?? 0), page, pageSize };
  }

  async update(userId: string, id: string, { title, amount, categoryId, date, note, accountId }: ExpenseData) {
    // MySQL reports 0 changed rows when nothing changed, so check the row exists first instead.
    const own = await this.db('expenses').where({ id, user_id: userId }).first('id');
    if (!own) return null;
    await this.db('expenses')
      .where({ id, user_id: userId })
      .update({ title, amount, category_id: categoryId, expense_date: date, note, account_id: accountId });
    return this.findById(userId, id);
  }

  async delete(userId: string, id: string) {
    const deleted = await this.db('expenses').where({ id, user_id: userId }).delete();
    return deleted > 0;
  }
}
