import type { ID, ISODateString } from '@/shared/types/common';

// Keep in sync with Backend/src/modules/expenses/expense.types.ts
export type ExpenseCategory =
  | 'food'
  | 'transport'
  | 'housing'
  | 'utilities'
  | 'shopping'
  | 'health'
  | 'entertainment'
  | 'other';

export interface Expense {
  id: ID;
  title: string;
  amount: number;
  category: ExpenseCategory;
  /** Calendar date, 'YYYY-MM-DD'. */
  date: ISODateString;
  note: string | null;
  createdAt: string;
}

/** Payload for creating an expense — the server assigns id and createdAt. */
export interface CreateExpenseInput {
  title: string;
  amount: number;
  category: ExpenseCategory;
  date: ISODateString;
  note?: string | null;
}

export interface ListExpensesParams {
  page: number; // 1-based
  pageSize: number;
  category?: ExpenseCategory;
}
