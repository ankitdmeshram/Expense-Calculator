import type { CategoryRef } from '@/features/categories';
import type { Expense, ExpenseAccount } from '@/features/expenses';
import type { ID, ISODateString } from '@/shared/types/common';

// Mirrors Backend/src/modules/subscriptions/subscription.types.ts (PublicSubscription).

export type SubscriptionStatus = 'active' | 'paused' | 'cancelled';

export interface Subscription {
  id: ID;
  name: string;
  amount: number;
  category: CategoryRef;
  /** Billed every this many months: 1 monthly, 3 quarterly, 12 yearly. */
  intervalMonths: number;
  /** Day of the month it bills on (shorter months: their last day). */
  billingDay: number;
  startDate: ISODateString;
  /** The next bill not yet paid or skipped. */
  nextDueDate: ISODateString;
  status: SubscriptionStatus;
  note: string | null;
  /** Bills are paid from this account by default; null: not tracked. */
  account: ExpenseAccount | null;
  /** Bills paid through the app, and their total. */
  paidCount: number;
  totalPaid: number;
  /** amount ÷ intervalMonths */
  monthlyCost: number;
  createdAt: string;
}

/** Every editable field (create and update). */
export interface SubscriptionInput {
  name: string;
  amount: number;
  categoryId: ID;
  intervalMonths: number;
  nextDueDate: ISODateString;
  /** Pays from this account by default. */
  accountId: ID | null;
  note: string | null;
}

/** "Mark paid": what was paid, and the expense's date. */
export interface PaymentInput {
  amount: number;
  paidOn: ISODateString;
  /** Paid from this account (null: not tracked). Left out: the subscription's own account. */
  accountId?: ID | null;
  note?: string | null;
}

export interface PaymentResult {
  subscription: Subscription;
  expense: Expense;
}

export interface UndoResult {
  subscription: Subscription;
  removedExpense: boolean;
}
