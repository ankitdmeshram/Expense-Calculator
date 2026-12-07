import type { ExpenseAccount } from '@/features/expenses';
import type { ID, ISODateString } from '@/shared/types/common';

// Mirrors Backend/src/modules/incomes/income.types.ts.

export type IncomeSource =
  'salary' | 'business' | 'freelance' | 'interest' | 'dividend' | 'rent' | 'refund' | 'gift' | 'other';

export interface Income {
  id: ID;
  title: string;
  amount: number;
  source: IncomeSource;
  date: ISODateString;
  /** The account it went into; null: not tracked. */
  account: ExpenseAccount | null;
  note: string | null;
  createdAt: string;
}

/** Every editable field (create and update). */
export interface IncomeInput {
  title: string;
  amount: number;
  source: IncomeSource;
  date: ISODateString;
  /** Received in this account: its balance goes up (on a card, what is owed goes down). */
  accountId: ID | null;
  note: string | null;
}

export interface IncomeFilters {
  source?: IncomeSource;
  accountId?: ID;
  from?: ISODateString;
  to?: ISODateString;
}

export interface ListIncomesParams extends IncomeFilters {
  page: number; // 1-based
  pageSize: number;
}

export interface IncomeTotals {
  amount: number;
  count: number;
}

/** Income over a period, by source (biggest first), and the same number of days before it. */
export interface IncomeSummary {
  from: ISODateString;
  to: ISODateString;
  total: IncomeTotals;
  previous: IncomeTotals & { from: ISODateString; to: ISODateString };
  bySource: (IncomeTotals & { source: IncomeSource; share: number })[];
}
