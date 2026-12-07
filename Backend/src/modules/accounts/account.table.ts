import type { Knex } from 'knex';

export type AccountType =
  | 'bank'
  | 'cash'
  | 'wallet'
  | 'deposit'
  | 'retirement'
  | 'investment'
  | 'gold'
  | 'property'
  | 'lent'
  | 'other_asset'
  | 'credit_card'
  | 'borrowed'
  | 'other_liability';

/** Exact shape of a row in the `accounts` table. */
export interface AccountRow {
  id: string;
  user_id: string;
  name: string;
  type: AccountType;
  institution: string | null;
  include_in_net_worth: number | boolean; // TINYINT(1)
  note: string | null;
  archived_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

/** Exact shape of a row in the `account_balances` table. */
export interface AccountBalanceRow {
  id: string;
  account_id: string;
  as_of: Date; // DATE, read as UTC midnight
  balance: string; // DECIMAL comes back from mysql2 as a string, to keep it exact
  note: string | null;
  created_at: Date;
  updated_at: Date;
}

declare module 'knex/types/tables.js' {
  interface Tables {
    accounts: Knex.CompositeTableType<
      AccountRow,
      Omit<AccountRow, 'include_in_net_worth' | 'archived_at' | 'created_at' | 'updated_at'> & {
        include_in_net_worth: boolean;
      },
      Partial<Omit<AccountRow, 'id' | 'user_id' | 'include_in_net_worth' | 'created_at' | 'updated_at'>> & {
        include_in_net_worth?: boolean;
      }
    >;
    account_balances: Knex.CompositeTableType<
      AccountBalanceRow,
      Omit<AccountBalanceRow, 'as_of' | 'balance' | 'created_at' | 'updated_at'> & { as_of: string; balance: number },
      Partial<{ balance: number; note: string | null }>
    >;
  }
}
