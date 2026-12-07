import type { Knex } from 'knex';

export type LoanType = 'home' | 'car' | 'personal' | 'education' | 'gold' | 'card_emi' | 'other';

/** Exact shape of a row in the `loans` table. */
export interface LoanRow {
  id: string;
  user_id: string;
  name: string;
  type: LoanType;
  principal: string; // DECIMAL comes back from mysql2 as a string, to keep it exact
  disbursed_amount: string | null;
  annual_rate: string;
  tenure_months: number;
  emi: string;
  category_id: string;
  first_emi_date: Date; // DATE, read as UTC midnight
  emi_day: number;
  start_date: Date;
  next_due_date: Date;
  account_id: string | null; // where "Mark paid" takes the money from by default
  note: string | null;
  created_at: Date;
  updated_at: Date;
}

type Writable =
  'principal' | 'disbursed_amount' | 'annual_rate' | 'emi' | 'first_emi_date' | 'start_date' | 'next_due_date';
type Written = {
  principal: number;
  disbursed_amount: number | null;
  annual_rate: number;
  emi: number;
  first_emi_date: string;
  start_date: string;
  next_due_date: string;
};

declare module 'knex/types/tables.js' {
  interface Tables {
    loans: Knex.CompositeTableType<
      LoanRow,
      Omit<LoanRow, Writable | 'account_id' | 'created_at' | 'updated_at'> & Written & { account_id?: string | null },
      Partial<Omit<LoanRow, Writable | 'id' | 'user_id' | 'created_at' | 'updated_at'> & Written>
    >;
  }
}
