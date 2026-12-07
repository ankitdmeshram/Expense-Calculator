import type { PageParams } from '../../shared/types/pagination.js';
import type { CategoryRef } from '../categories/category.types.js';
import type { Condition, ConditionMatch } from './expense.conditions.js';

export interface ExpenseEntity {
  id: string;
  userId: string;
  title: string;
  amount: number;
  category: CategoryRef;
  /** Calendar date, 'YYYY-MM-DD' (no time zone). */
  date: string;
  note: string | null;
  createdAt: Date;
}

/** Shape returned by the API. */
export type PublicExpense = Omit<ExpenseEntity, 'userId'>;

/** Every editable field of an expense (create and update). */
export interface ExpenseData {
  title: string;
  amount: number;
  categoryId: string;
  date: string;
  note: string | null;
}

export interface ListExpensesParams extends PageParams {
  categoryId?: string;
  /** Calendar dates 'YYYY-MM-DD', both included. */
  from?: string;
  to?: string;
  /** Extra conditions (amount, title, …), see expense.conditions.ts. */
  where?: Condition[];
  match?: ConditionMatch;
}

export const toPublicExpense = ({ userId: _userId, ...expense }: ExpenseEntity): PublicExpense => expense;
