import type { Paginated } from '../../shared/types/pagination.js';
import type { ExpenseRepository } from './expense.repository.js';
import type { CreateExpenseDto } from './expense.schemas.js';
import { toPublicExpense, type ListExpensesParams, type PublicExpense } from './expense.types.js';

/** Expense rules. Knows nothing about HTTP or Knex. */
export class ExpenseService {
  constructor(private readonly expenses: ExpenseRepository) {}

  async create(userId: string, dto: CreateExpenseDto): Promise<PublicExpense> {
    return toPublicExpense(await this.expenses.create(userId, { ...dto, note: dto.note ?? null }));
  }

  async list(userId: string, params: ListExpensesParams): Promise<Paginated<PublicExpense>> {
    const page = await this.expenses.list(userId, params);
    return { ...page, items: page.items.map(toPublicExpense) };
  }
}
