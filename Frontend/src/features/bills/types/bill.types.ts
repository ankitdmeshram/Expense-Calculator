import type { CategoryRef } from "@/features/categories";
import type { Expense, ExpenseAccount } from "@/features/expenses";
import type { ID, ISODateString } from "@/shared/types/common";

// Mirrors Backend/src/modules/bills/bill.types.ts (PublicBill).

export type BillStatus = "active" | "paused" | "stopped";

/** Something due every few months whose amount changes each time: electricity, water, phone, a card statement. */
export interface Bill {
  id: ID;
  name: string;
  /** A typical bill, for planning; null: not known. The real amount is entered when paying. */
  expectedAmount: number | null;
  category: CategoryRef;
  /** Due every this many months: 1 monthly, 2 bi-monthly, 3 quarterly, … */
  intervalMonths: number;
  /** Day of the month it's due on (shorter months: their last day). */
  billingDay: number;
  startDate: ISODateString;
  /** The next bill not yet paid or skipped. */
  nextDueDate: ISODateString;
  status: BillStatus;
  note: string | null;
  /** Paid from this account by default; null: not tracked. */
  account: ExpenseAccount | null;
  /** Bills paid through the app, and their total. */
  paidCount: number;
  totalPaid: number;
  /** The most recent payment; null before the first one. */
  lastPaidAmount: number | null;
  lastPaidOn: ISODateString | null;
  /** totalPaid ÷ paidCount; null before the first payment. */
  averagePaid: number | null;
  /** expectedAmount, else lastPaidAmount; null: no idea yet. */
  estimatedAmount: number | null;
  /** estimatedAmount ÷ intervalMonths; null without an estimate. */
  monthlyEstimate: number | null;
  createdAt: string;
}

/** Every editable field (create and update). */
export interface BillInput {
  name: string;
  expectedAmount: number | null;
  categoryId: ID;
  intervalMonths: number;
  nextDueDate: ISODateString;
  /** Pays from this account by default. */
  accountId: ID | null;
  note: string | null;
}

/** "Mark paid": what this bill came to, and the expense's date. */
export interface BillPaymentInput {
  amount: number;
  paidOn: ISODateString;
  /** Paid from this account (null: not tracked). Left out: the bill's own account. */
  accountId?: ID | null;
  note?: string | null;
}

export interface BillPaymentResult {
  bill: Bill;
  expense: Expense;
}

export interface BillUndoResult {
  bill: Bill;
  removedExpense: boolean;
}
