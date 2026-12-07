import type { CategoryRef } from '../categories/category.types.js';
import type { AccountRef } from '../expenses/expense.types.js';
import type { LoanMovement } from './flexi.js';
import type { LoanKind, LoanType } from './loan.table.js';

export type { LoanKind, LoanType };
export const LOAN_KINDS = ['emi', 'flexi'] as const;
export const LOAN_TYPES = ['home', 'car', 'personal', 'education', 'gold', 'card_emi', 'other'] as const;

export interface LoanEntity {
  id: string;
  userId: string;
  name: string;
  type: LoanType;
  /** 'emi': fixed EMIs; 'flexi': a limit to withdraw from and repay into, interest on what is used. */
  kind: LoanKind;
  /** Sanctioned amount (flexi: the limit). */
  principal: number;
  /** Paid out so far, if less than sanctioned (staged disbursement); null: all of it. EMIs are on this. */
  disbursedAmount: number | null;
  /** Fixed interest, % per year. */
  annualRate: number;
  tenureMonths: number;
  /** Flexi hybrid: the first dues are interest only. 0 otherwise. */
  interestOnlyMonths: number;
  /** Flexi: the EMI of the whole limit after the interest-only months (the most it can be). */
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
  /** Flexi: what moved its outstanding, oldest first. Empty for EMI loans. */
  movements: LoanMovement[];
  createdAt: Date;
}

/** Where a flexi loan stands today, and its next due. */
export interface FlexiStatus {
  /** Outstanding now. */
  used: number;
  /** The limit now (it comes down after the interest-only months). */
  limit: number;
  /** limit − used (never below 0). */
  available: number;
  /** The next due: its interest (estimated on today's outstanding) and the principal it requires. */
  nextInterest: number;
  nextPrincipal: number;
  /** The limit after the next due. */
  nextLimit: number;
  /**
   * The EMI (principal + interest) on what is used now, after the interest-only months: the next one's, or
   * during them, the one they'll start with. 0 when nothing is used.
   */
  emi: number;
  /** What was owed when tracking started. */
  opening: number;
  /** Withdrawals (and the opening amount), and repayments, since tracking started. */
  withdrawn: number;
  repaid: number;
}

/** Shape returned by the API: the stored loan plus where it stands, without the owner. */
export type PublicLoan = Omit<LoanEntity, 'userId' | 'movements'> & {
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
  /** Flexi loans only. */
  flexi: FlexiStatus | null;
};

/** Every editable field. */
export interface LoanData {
  name: string;
  type: LoanType;
  kind: LoanKind;
  interestOnlyMonths: number;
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
