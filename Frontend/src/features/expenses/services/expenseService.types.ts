import type { ID, Paginated } from '@/shared/types/common';
import type { Expense, ExpenseInput, ListExpensesParams } from '../types/expense.types';

/** Contract every expense implementation (HTTP, mock) must satisfy. Always the signed-in user's data. */
export interface ExpenseService {
  list(params: ListExpensesParams, signal?: AbortSignal): Promise<Paginated<Expense>>;
  create(input: ExpenseInput): Promise<Expense>;
  /** Replaces every field of the expense. */
  update(id: ID, input: ExpenseInput): Promise<Expense>;
  remove(id: ID): Promise<void>;
}
