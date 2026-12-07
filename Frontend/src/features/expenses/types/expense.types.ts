import type { CategoryRef } from '@/features/categories';
import type { ConditionSet } from '../conditions/conditions';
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
  /** The account that paid it; null if not given. */
  account: ExpenseAccount | null;
  createdAt: string;
}

/** The account an expense was paid from, as embedded by the API. */
export interface ExpenseAccount {
  id: ID;
  name: string;
  type: string;
}

/** Accounts the forms offer, passed in by the page (accounts is another feature). */
export type { AccountOption } from '@/shared/components/AccountSelect';

/** Payload for creating or updating an expense — the server assigns id and createdAt. */
export interface ExpenseInput {
  title: string;
  amount: number;
  categoryId: ID;
  date: ISODateString;
  note?: string | null;
  /** Paid from this account; null or left out: not tracked. */
  accountId?: ID | null;
}

/** What the expense list can be narrowed to. Dates are 'YYYY-MM-DD', both included. */
export interface ExpenseFilters {
  categoryId?: ID;
  from?: ISODateString;
  to?: ISODateString;
  /** Extra conditions (amount, title, …); omitted when there are none. */
  conditions?: ConditionSet;
}

export interface ListExpensesParams extends ExpenseFilters {
  page: number; // 1-based
  pageSize: number;
}
