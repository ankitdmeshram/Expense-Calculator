import type { CategoryRef } from "../categories/category.types.js";
import type { AccountRef } from "../expenses/expense.types.js";
import type { BillStatus } from "./bill.table.js";

export type { BillStatus };

export interface BillEntity {
  id: string;
  userId: string;
  name: string;
  /** A typical bill, for planning (the real amount is entered when paying); null: not known. */
  expectedAmount: number | null;
  category: CategoryRef;
  /** Due every this many months: 1 monthly, 2 bi-monthly, 3 quarterly, … */
  intervalMonths: number;
  /** Day of the month it is due on (shorter months: their last day). */
  billingDay: number;
  /** 'YYYY-MM-DD': the first bill tracked here. */
  startDate: string;
  /** 'YYYY-MM-DD': the next bill not yet paid or skipped. */
  nextDueDate: string;
  status: BillStatus;
  note: string | null;
  /** The account it is paid from by default; null: not tracked. */
  account: AccountRef | null;
  /** Bills paid through the app, and their total. */
  paidCount: number;
  totalPaid: number;
  /** The most recent payment (by due date); null before the first one. */
  lastPaidAmount: number | null;
  lastPaidOn: string | null;
  createdAt: Date;
}

/** Shape returned by the API: the entity plus estimates, without the owner. */
export type PublicBill = Omit<BillEntity, "userId"> & {
  /** totalPaid ÷ paidCount; null before the first payment. */
  averagePaid: number | null;
  /** What the next bill will probably be: the expected amount, else the last one paid; null: no idea yet. */
  estimatedAmount: number | null;
  /** estimatedAmount ÷ intervalMonths; null when there is no estimate. */
  monthlyEstimate: number | null;
};

/** Every editable field. */
export interface BillData {
  name: string;
  expectedAmount: number | null;
  categoryId: string;
  intervalMonths: number;
  nextDueDate: string;
  accountId: string | null;
  note: string | null;
}

/** Built-in category new bills default to in the app. */
export const BILL_CATEGORY_ID = "utilities";
export const MAX_INTERVAL_MONTHS = 36;

const round2 = (n: number) => Math.round(n * 100) / 100;

export const toPublicBill = ({
  userId: _userId,
  ...b
}: BillEntity): PublicBill => {
  const estimatedAmount = b.expectedAmount ?? b.lastPaidAmount;
  return {
    ...b,
    averagePaid: b.paidCount ? round2(b.totalPaid / b.paidCount) : null,
    estimatedAmount,
    monthlyEstimate:
      estimatedAmount === null
        ? null
        : round2(estimatedAmount / b.intervalMonths),
  };
};
