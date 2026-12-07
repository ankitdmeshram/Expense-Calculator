import type { CategoryRef } from '../categories/category.types.js';
import type { AccountRef } from '../expenses/expense.types.js';
import type { SubscriptionStatus } from './subscription.table.js';

export type { SubscriptionStatus };

export interface SubscriptionEntity {
  id: string;
  userId: string;
  name: string;
  amount: number;
  category: CategoryRef;
  /** Billed every this many months: 1 monthly, 3 quarterly, 12 yearly. */
  intervalMonths: number;
  /** Day of the month it bills on (shorter months: their last day). */
  billingDay: number;
  /** 'YYYY-MM-DD': the first bill tracked here. */
  startDate: string;
  /** 'YYYY-MM-DD': the next bill not yet paid or skipped. */
  nextDueDate: string;
  status: SubscriptionStatus;
  note: string | null;
  /** The account bills are paid from by default; null: not tracked. */
  account: AccountRef | null;
  /** Bills paid through the app, and their total. */
  paidCount: number;
  totalPaid: number;
  createdAt: Date;
}

/** Shape returned by the API: the entity plus what it costs per month, without the owner. */
export type PublicSubscription = Omit<SubscriptionEntity, 'userId'> & { monthlyCost: number };

/** Every editable field. */
export interface SubscriptionData {
  name: string;
  amount: number;
  categoryId: string;
  intervalMonths: number;
  nextDueDate: string;
  accountId: string | null;
  note: string | null;
}

/** Built-in category new subscriptions default to in the app. */
export const SUBSCRIPTION_CATEGORY_ID = 'subscriptions';
export const MAX_INTERVAL_MONTHS = 36;

const round2 = (n: number) => Math.round(n * 100) / 100;

export const toPublicSubscription = ({ userId: _userId, ...s }: SubscriptionEntity): PublicSubscription => ({
  ...s,
  monthlyCost: round2(s.amount / s.intervalMonths),
});
