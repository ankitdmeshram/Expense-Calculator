import type { CategoryRef } from '../categories/category.types.js';
import type { AccountRef } from '../expenses/expense.types.js';
import type { LoanType } from './loan.table.js';

export type { LoanType };
export const LOAN_TYPES = ['home', 'car', 'personal', 'education', 'gold', 'card_emi', 'other'] as const;

export interface LoanEntity {
  id: string;
  userId: string;
  name: string;
  type: LoanType;
  /** Sanctioned amount. */
  principal: number;
  /** Paid out so far, if less than sanctioned (staged disbursement); null: all of it. EMIs are on this. */
  disbursedAmount: number | null;
  /** Fixed interest, % per year. */
  annualRate: number;
  tenureMonths: number;
  emi: number;
  category: CategoryRef;
  /** 'YYYY-MM-DD' */
  firstEmiDate: string;
  /** Day of the month EMIs fall on (shorter months: their last day). */
  emiDay: number;
  /** 'YYYY-MM-DD': the first EMI tracked here; earlier ones were paid outside the app. */
  startDate: string;
  /** 'YYYY-MM-DD': the next unpaid EMI (past the last one once the loan is repaid). */
  nextDueDate: string;
  note: string | null;
  /** The account EMIs are paid from by default; null: not tracked. */
  account: AccountRef | null;
  /** EMIs paid through the app, and their total. */
  paidCount: number;
  totalPaid: number;
  createdAt: Date;
}

/** Shape returned by the API: the stored loan plus where it stands, without the owner. */
export type PublicLoan = Omit<LoanEntity, 'userId'> & {
  /** EMIs in the schedule (fewer than the tenure if the EMI repays it sooner). */
  instalments: number;
  /** EMIs paid so far, in the app or before it. */
  instalmentsPaid: number;
  /** The next EMI's amount (the last one can differ); null once repaid. */
  nextAmount: number | null;
  /** 'YYYY-MM-DD' of the last EMI. */
  endDate: string;
  completed: boolean;
  outstanding: number;
  principalPaid: number;
  interestPaid: number;
  totalInterest: number;
  totalPayable: number;
  /** What the EMIs are on: disbursedAmount, or principal when not given. */
  amountLent: number;
  /** principal − amountLent: sanctioned but not paid out yet. */
  undisbursed: number;
};

/** Every editable field. */
export interface LoanData {
  name: string;
  type: LoanType;
  principal: number;
  disbursedAmount: number | null;
  annualRate: number;
  tenureMonths: number;
  emi: number;
  categoryId: string;
  firstEmiDate: string;
  accountId: string | null;
  note: string | null;
}

/** Built-in category new loans default to in the app. */
export const LOAN_CATEGORY_ID = 'loan-emi';
export const MAX_TENURE_MONTHS = 480;
export const MAX_ANNUAL_RATE = 60;
