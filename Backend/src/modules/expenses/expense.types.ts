import type { PageParams } from '../../shared/types/pagination.js';

// Keep in sync with Frontend/src/features/expenses/types/expense.types.ts
export const EXPENSE_CATEGORIES = [
  'food',
  'transport',
  'housing',
  'utilities',
  'shopping',
  'health',
  'entertainment',
  'other',
] as const;
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export interface ExpenseEntity {
  id: string;
  userId: string;
  title: string;
  amount: number;
  category: ExpenseCategory;
  /** Calendar date, 'YYYY-MM-DD' (no time zone). */
  date: string;
  note: string | null;
  createdAt: Date;
}

/** Shape returned by the API. */
export type PublicExpense = Omit<ExpenseEntity, 'userId'>;

export interface CreateExpenseData {
  title: string;
  amount: number;
  category: ExpenseCategory;
  date: string;
  note: string | null;
}

export interface ListExpensesParams extends PageParams {
  category?: ExpenseCategory;
}

export const toPublicExpense = ({ userId: _userId, ...expense }: ExpenseEntity): PublicExpense => expense;
