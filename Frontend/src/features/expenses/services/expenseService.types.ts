import type { Paginated } from '@/shared/types/common';
import type { CreateExpenseInput, Expense, ListExpensesParams } from '../types/expense.types';

/** Contract every expense implementation (HTTP, mock) must satisfy. Always the signed-in user's data. */
export interface ExpenseService {
  list(params: ListExpensesParams, signal?: AbortSignal): Promise<Paginated<Expense>>;
  create(input: CreateExpenseInput): Promise<Expense>;
}
