import type { Knex } from 'knex';

export type IncomeSource =
  'salary' | 'business' | 'freelance' | 'interest' | 'dividend' | 'rent' | 'refund' | 'gift' | 'other';

/** Exact shape of a row in the `incomes` table. */
export interface IncomeRow {
  id: string;
  user_id: string;
  title: string;
  amount: string; // DECIMAL comes back from mysql2 as a string, to keep it exact
  source: IncomeSource;
  income_date: Date; // DATE, read as UTC midnight
  account_id: string | null; // the account it went into, if given
  note: string | null;
  created_at: Date;
  updated_at: Date;
}

type Written = { amount: number; income_date: string };

declare module 'knex/types/tables.js' {
  interface Tables {
    incomes: Knex.CompositeTableType<
      IncomeRow,
      Omit<IncomeRow, 'amount' | 'income_date' | 'created_at' | 'updated_at'> & Written,
      Partial<Omit<IncomeRow, 'id' | 'user_id' | 'amount' | 'income_date' | 'created_at' | 'updated_at'> & Written>
    >;
  }
}
