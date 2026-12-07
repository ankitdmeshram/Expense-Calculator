import type { CategoryRef } from '@/features/categories';
import type { Expense, ExpenseAccount } from '@/features/expenses';
import type { ID, ISODateString } from '@/shared/types/common';

// Mirrors Backend/src/modules/loans/loan.types.ts (PublicLoan).

export type LoanType = 'home' | 'car' | 'personal' | 'education' | 'gold' | 'card_emi' | 'other';
/** 'emi': fixed EMIs. 'flexi': a limit to withdraw from and repay into, interest only on what is used. */
export type LoanKind = 'emi' | 'flexi';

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
  /** The EMI on what is used now, after the interest-only months (the next one's, or the one they'll start with). */
  emi: number;
  /** What was owed when tracking started. */
  opening: number;
  /** Withdrawals (and the amount owed when tracking started), and repayments. */
  withdrawn: number;
  repaid: number;
}

/** What moved a flexi loan's outstanding. */
export interface LoanMovement {
  id: ID;
  /** 'opening': owed when tracking started; 'principal': the principal part of a due paid. */
  kind: 'opening' | 'withdrawal' | 'repayment' | 'principal';
  amount: number;
  date: ISODateString;
  account: { id: ID; name: string } | null;
  dueDate: ISODateString | null;
  note: string | null;
  /** Outstanding after it. */
  usedAfter: number;
}

/** A withdrawal or repayment. */
export interface LoanMovementInput {
  amount: number;
  date: ISODateString;
  /** Withdrawal: into this account; repayment: from it (null: not tracked). Left out: the loan's own. */
  accountId?: ID | null;
  note?: string | null;
}

export interface Loan {
  id: ID;
  name: string;
  type: LoanType;
  kind: LoanKind;
  /** Sanctioned amount (flexi: the limit). */
  principal: number;
  /** Paid out so far, if less than sanctioned; null: all of it. EMIs are on this. */
  disbursedAmount: number | null;
  /** Fixed interest, % per year. */
  annualRate: number;
  tenureMonths: number;
  /** Flexi hybrid: the first dues are interest only. 0 otherwise. */
  interestOnlyMonths: number;
  /** Flexi: the EMI of the whole limit after the interest-only months (the most it can be). */
  emi: number;
  category: CategoryRef;
  firstEmiDate: ISODateString;
  /** Day of the month EMIs fall on (shorter months: their last day). */
  emiDay: number;
  /** The first EMI tracked in the app; earlier ones were paid outside it. */
  startDate: ISODateString;
  /** The next unpaid EMI (past the last one once repaid). */
  nextDueDate: ISODateString;
  note: string | null;
  /** EMIs are paid from this account by default; null: not tracked. */
  account: ExpenseAccount | null;
  /** EMIs paid through the app, and their total. */
  paidCount: number;
  totalPaid: number;
  /** EMIs in the schedule (fewer than the tenure if the EMI repays it sooner). */
  instalments: number;
  /** EMIs paid so far, in the app or before it. */
  instalmentsPaid: number;
  /** The next EMI's amount (the last one can differ); null once repaid. */
  nextAmount: number | null;
  /** The last EMI's date. */
  endDate: ISODateString;
  completed: boolean;
  outstanding: number;
  principalPaid: number;
  interestPaid: number;
  totalInterest: number;
  totalPayable: number;
  /** What the EMIs are on: disbursedAmount, or principal when not given. */
  amountLent: number;
  /** Sanctioned but not paid out yet. */
  undisbursed: number;
  /** Flexi loans only. */
  flexi: FlexiStatus | null;
  createdAt: string;
}

/** Every editable field (create and update). */
export interface LoanInput {
  name: string;
  type: LoanType;
  kind: LoanKind;
  /** Flexi hybrid: the first dues are interest only. */
  interestOnlyMonths: number;
  /** Flexi: what is owed now, when tracking starts. */
  openingOutstanding: number | null;
  principal: number;
  /** Optional: paid out so far, if less than sanctioned. */
  disbursedAmount: number | null;
  annualRate: number;
  tenureMonths: number;
  /** Null: calculated by the server. */
  emi: number | null;
  categoryId: ID;
  firstEmiDate: ISODateString;
  /** EMIs already paid; the next one is the one to pay. */
  instalmentsPaid: number;
  /** EMIs are paid from this account by default. */
  accountId: ID | null;
  note: string | null;
}

/** "Mark paid": what was paid, and the expense's date. */
export interface EmiPaymentInput {
  amount: number;
  paidOn: ISODateString;
  /** Paid from this account (null: not tracked). Left out: the loan's own account. */
  accountId?: ID | null;
  note?: string | null;
}

export interface EmiPaymentResult {
  loan: Loan;
  /** Null: a flexi due of nothing, marked with 0. */
  expense: Expense | null;
}

export interface EmiUndoResult {
  loan: Loan;
  removedExpense: boolean;
}
