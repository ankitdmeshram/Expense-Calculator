import type { CategoryRef } from '@/features/categories';
import type { Expense, ExpenseAccount } from '@/features/expenses';
import type { ID, ISODateString } from '@/shared/types/common';

// Mirrors Backend/src/modules/loans/loan.types.ts (PublicLoan).

export type LoanType = 'home' | 'car' | 'personal' | 'education' | 'gold' | 'card_emi' | 'other';

export interface Loan {
  id: ID;
  name: string;
  type: LoanType;
  /** Sanctioned amount. */
  principal: number;
  /** Paid out so far, if less than sanctioned; null: all of it. EMIs are on this. */
  disbursedAmount: number | null;
  /** Fixed interest, % per year. */
  annualRate: number;
  tenureMonths: number;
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
  createdAt: string;
}

/** Every editable field (create and update). */
export interface LoanInput {
  name: string;
  type: LoanType;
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
  expense: Expense;
}

export interface EmiUndoResult {
  loan: Loan;
  removedExpense: boolean;
}
