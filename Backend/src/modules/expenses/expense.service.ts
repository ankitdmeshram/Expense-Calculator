import { AppError } from '../../shared/errors/AppError.js';
import type { Paginated } from '../../shared/types/pagination.js';
import type { CategoryRepository } from '../categories/category.repository.js';
import type { ExpenseRepository } from './expense.repository.js';
import type { ExpenseDto } from './expense.schemas.js';
import { toPublicExpense, type ExpenseData, type ListExpensesParams, type PublicExpense } from './expense.types.js';

/** Expense rules. Knows nothing about HTTP or Knex. */
export class ExpenseService {
  constructor(
    private readonly expenses: ExpenseRepository,
    private readonly categories: Pick<CategoryRepository, 'findAccessible'>,
  ) {}

  async create(userId: string, dto: ExpenseDto): Promise<PublicExpense> {
    return toPublicExpense(await this.expenses.create(userId, await this.toData(userId, dto)));
  }

  async list(userId: string, params: ListExpensesParams): Promise<Paginated<PublicExpense>> {
    const page = await this.expenses.list(userId, params);
    return { ...page, items: page.items.map(toPublicExpense) };
  }

  // Someone else's expense gets the same 404 as a missing one, so ids can't be probed.
  async update(userId: string, id: string, dto: ExpenseDto): Promise<PublicExpense> {
    const updated = await this.expenses.update(userId, id, await this.toData(userId, dto));
    if (!updated) throw AppError.notFound('Expense not found');
    return toPublicExpense(updated);
  }

  async delete(userId: string, id: string): Promise<void> {
    if (!(await this.expenses.delete(userId, id))) throw AppError.notFound('Expense not found');
  }

  /** The category must be a built-in or one of the user's own, never someone else's. */
  private async toData(userId: string, { categoryId, note, ...rest }: ExpenseDto): Promise<ExpenseData> {
    if (!(await this.categories.findAccessible(userId, categoryId))) {
      throw AppError.validation({ categoryId: ['Pick a category'] });
    }
    return { ...rest, categoryId, note: note ?? null };
  }
}
