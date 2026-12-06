import { randomUUID } from 'node:crypto';
import type { Db } from '../../db/knex.js';
import type { Paginated } from '../../shared/types/pagination.js';
import type { ExpenseRow } from './expense.table.js';
import type { CreateExpenseData, ExpenseEntity, ListExpensesParams } from './expense.types.js';

/** Every method is scoped to one user: a user can never read or change another's expenses. */
export interface ExpenseRepository {
  create(userId: string, data: CreateExpenseData): Promise<ExpenseEntity>;
  findById(userId: string, id: string): Promise<ExpenseEntity | null>;
  list(userId: string, params: ListExpensesParams): Promise<Paginated<ExpenseEntity>>;
}

const toEntity = (row: ExpenseRow): ExpenseEntity => ({
  id: row.id,
  userId: row.user_id,
  title: row.title,
  amount: Number(row.amount),
  category: row.category,
  date: row.expense_date.toISOString().slice(0, 10),
  note: row.note,
  createdAt: row.created_at,
});

export class KnexExpenseRepository implements ExpenseRepository {
  constructor(private readonly db: Db) {}

  async create(userId: string, { title, amount, category, date, note }: CreateExpenseData) {
    const id = randomUUID();
    await this.db('expenses').insert({ id, user_id: userId, title, amount, category, expense_date: date, note });
    const expense = await this.findById(userId, id);
    if (!expense) throw new Error(`Expense ${id} not found after insert`);
    return expense;
  }

  async findById(userId: string, id: string) {
    const row = await this.db('expenses').where({ id, user_id: userId }).first();
    return row ? toEntity(row) : null;
  }

  async list(userId: string, { page, pageSize, category }: ListExpensesParams) {
    const query = this.db('expenses')
      .where({ user_id: userId })
      .modify((q) => {
        if (category) q.where({ category });
      });

    const [rows, countRow] = await Promise.all([
      query
        .clone()
        .orderBy([
          { column: 'expense_date', order: 'desc' },
          { column: 'created_at', order: 'desc' },
        ])
        .limit(pageSize)
        .offset((page - 1) * pageSize),
      query.clone().count<{ total: number | string }>({ total: '*' }).first(),
    ]);

    return { items: rows.map(toEntity), total: Number(countRow?.total ?? 0), page, pageSize };
  }
}
