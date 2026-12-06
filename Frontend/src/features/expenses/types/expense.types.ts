import type { CategoryRef } from '@/features/categories';
import type { ID, ISODateString } from '@/shared/types/common';

export interface Expense {
  id: ID;
  title: string;
  amount: number;
  /** The expense's category, embedded by the API. */
  category: CategoryRef;
  /** Calendar date, 'YYYY-MM-DD'. */
  date: ISODateString;
  note: string | null;
  createdAt: string;
}

/** Payload for creating or updating an expense — the server assigns id and createdAt. */
export interface ExpenseInput {
  title: string;
  amount: number;
  categoryId: ID;
  date: ISODateString;
  note?: string | null;
}

export interface ListExpensesParams {
  page: number; // 1-based
  pageSize: number;
  categoryId?: ID;
}
