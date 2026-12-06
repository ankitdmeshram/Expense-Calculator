import type { ID, ISODateString } from '@/shared/types/common';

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
  date: ISODateString;
  note?: string;
}

/** Payload for creating an expense — the server/storage assigns the id. */
export type CreateExpenseInput = Omit<Expense, 'id'>;
export type UpdateExpenseInput = Partial<CreateExpenseInput>;
