import type { Knex } from 'knex';

/** Exact shape of a row in the `transfers` table. */
export interface TransferRow {
  id: string;
  user_id: string;
  from_account_id: string;
  to_account_id: string;
  amount: string; // DECIMAL comes back from mysql2 as a string, to keep it exact
  transfer_date: Date; // DATE, read as UTC midnight
  note: string | null;
  created_at: Date;
  updated_at: Date;
}

type Written = { amount: number; transfer_date: string };

declare module 'knex/types/tables.js' {
  interface Tables {
    transfers: Knex.CompositeTableType<
      TransferRow,
      Omit<TransferRow, 'amount' | 'transfer_date' | 'created_at' | 'updated_at'> & Written,
      Partial<Omit<TransferRow, 'id' | 'user_id' | 'amount' | 'transfer_date' | 'created_at' | 'updated_at'> & Written>
    >;
  }
}
