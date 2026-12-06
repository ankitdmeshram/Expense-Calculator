import type { Knex } from 'knex';

/** Exact shape of a row in the `expenses` table. */
export interface ExpenseRow {
  id: string;
  user_id: string;
  title: string;
  amount: string; // DECIMAL comes back from mysql2 as a string, to keep it exact
  category_id: string; // FK to categories.id
  expense_date: Date; // DATE, read as UTC midnight (connection timezone is 'Z')
  note: string | null;
  created_at: Date;
  updated_at: Date;
}

declare module 'knex/types/tables.js' {
  interface Tables {
    expenses: Knex.CompositeTableType<
      ExpenseRow,
      Omit<ExpenseRow, 'amount' | 'expense_date' | 'created_at' | 'updated_at'> & { amount: number; expense_date: string },
      Partial<Omit<ExpenseRow, 'id' | 'user_id' | 'amount' | 'expense_date' | 'created_at' | 'updated_at'>> & {
        amount?: number;
        expense_date?: string;
      }
    >;
  }
}
