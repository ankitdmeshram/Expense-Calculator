import type { PageParams } from '../../shared/types/pagination.js';
import type { AccountRef } from '../expenses/expense.types.js';
import type { IncomeSource } from './income.table.js';

export type { IncomeSource };
export const INCOME_SOURCES = [
  'salary',
  'business',
  'freelance',
  'interest',
  'dividend',
  'rent',
  'refund',
  'gift',
  'other',
] as const;

export interface IncomeEntity {
  id: string;
  userId: string;
  title: string;
  amount: number;
  source: IncomeSource;
  /** 'YYYY-MM-DD' */
  date: string;
  /** The account it went into; null: not tracked. */
  account: AccountRef | null;
  note: string | null;
  createdAt: Date;
}

export type PublicIncome = Omit<IncomeEntity, 'userId'>;

/** Every editable field (create and update). */
export interface IncomeData {
  title: string;
  amount: number;
  source: IncomeSource;
  date: string;
  accountId: string | null;
  note: string | null;
}

export interface IncomeFilters {
  source?: IncomeSource;
  accountId?: string;
  /** Calendar dates 'YYYY-MM-DD', both included. */
  from?: string;
  to?: string;
}

export type ListIncomesParams = PageParams & IncomeFilters;

export interface IncomeTotals {
  amount: number;
  count: number;
}

/** Income over a period: the total, the same number of days before it, and by source (biggest first). */
export interface IncomeSummary {
  from: string;
  to: string;
  total: IncomeTotals;
  previous: IncomeTotals & { from: string; to: string };
  bySource: (IncomeTotals & { source: IncomeSource; share: number })[];
}

export const MAX_SUMMARY_DAYS = 3660;

export const toPublicIncome = ({ userId: _userId, ...i }: IncomeEntity): PublicIncome => i;
