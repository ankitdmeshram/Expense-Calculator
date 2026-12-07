import type { Knex } from 'knex';

export type SubscriptionStatus = 'active' | 'paused' | 'cancelled';

/** Exact shape of a row in the `subscriptions` table. */
export interface SubscriptionRow {
  id: string;
  user_id: string;
  name: string;
  amount: string; // DECIMAL comes back from mysql2 as a string, to keep it exact
  category_id: string;
  interval_months: number;
  billing_day: number;
  start_date: Date; // DATE, read as UTC midnight
  next_due_date: Date;
  status: SubscriptionStatus;
  note: string | null;
  account_id: string | null; // where "Mark paid" takes the money from by default
  created_at: Date;
  updated_at: Date;
}

type Writable = 'amount' | 'start_date' | 'next_due_date';
type Written = { amount: number; start_date: string; next_due_date: string };

declare module 'knex/types/tables.js' {
  interface Tables {
    subscriptions: Knex.CompositeTableType<
      SubscriptionRow,
      Omit<SubscriptionRow, Writable | 'status' | 'account_id' | 'created_at' | 'updated_at'> &
        Written & { status?: SubscriptionStatus; account_id?: string | null },
      Partial<Omit<SubscriptionRow, Writable | 'id' | 'user_id' | 'created_at' | 'updated_at'> & Written>
    >;
  }
}
