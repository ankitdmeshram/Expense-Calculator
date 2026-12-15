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
  account_id: string | null; // the account that paid it, if given
  subscription_id: string | null; // set when this expense paid a subscription bill
  loan_id: string | null; // set when this expense paid a loan EMI
  bill_id: string | null; // set when this expense paid a bill
  due_date: Date | null; // …and which bill or EMI (its due date)
  created_at: Date;
  updated_at: Date;
}

type Link = 'subscription_id' | 'loan_id' | 'bill_id' | 'due_date';

declare module 'knex/types/tables.js' {
  interface Tables {
    expenses: Knex.CompositeTableType<
      ExpenseRow,
      Omit<ExpenseRow, Link | 'account_id' | 'amount' | 'expense_date' | 'created_at' | 'updated_at'> & {
        amount: number;
        expense_date: string;
        account_id?: string | null;
        subscription_id?: string | null;
        loan_id?: string | null;
        bill_id?: string | null;
        due_date?: string | null;
      },
      // The link is set once, when a bill is paid; editing the expense never changes it.
      Partial<Omit<ExpenseRow, Link | 'id' | 'user_id' | 'amount' | 'expense_date' | 'created_at' | 'updated_at'>> & {
        amount?: number;
        expense_date?: string;
      }
    >;
  }
}
