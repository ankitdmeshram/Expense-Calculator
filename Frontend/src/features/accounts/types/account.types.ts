import type { ID, ISODateString } from '@/shared/types/common';

// Mirrors Backend/src/modules/accounts/account.types.ts (PublicAccount, BalanceEntry, NetWorthSummary).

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

/** Owned (asset) or owed (liability). A liability's balance is what is owed, as a positive number. */
export type AccountKind = 'asset' | 'liability';

export interface Account {
  id: ID;
  name: string;
  type: AccountType;
  kind: AccountKind;
  institution: string | null;
  includeInNetWorth: boolean;
  note: string | null;
  /** Set once the account is closed: it keeps its history and no longer counts. */
  archivedAt: string | null;
  /** Latest balance entered (null only if all its balances were deleted). */
  balance: number | null;
  balanceDate: ISODateString | null;
  /** The balance entered before that one, to show the change. */
  previousBalance: number | null;
  previousDate: ISODateString | null;
  /** How many balances were entered. */
  entries: number;
  /**
   * Today's balance: the latest one entered plus what moved after that day (expenses paid from it, transfers).
   * For a liability: what is owed now.
   */
  liveBalance: number | null;
  /** What moved after `balanceDate`: money in (transfers in) and out (expenses paid from it, transfers out). */
  since: { moneyIn: number; moneyOut: number; count: number };
  createdAt: string;
}

/** Every editable field of an account (update). */
export interface AccountInput {
  name: string;
  type: AccountType;
  institution: string | null;
  includeInNetWorth: boolean;
  note: string | null;
}

/** A new account, with its balance now. */
export interface AccountCreateInput extends AccountInput {
  balance: number;
  balanceDate: ISODateString;
}

/** One balance entered for an account. */
export interface BalanceEntry {
  accountId: ID;
  asOf: ISODateString;
  balance: number;
  note: string | null;
  /**
   * What the app expected that day: the balance before plus what moved in between; null for the first.
   * `balance − expected` moved without being recorded.
   */
  expected: number | null;
}

/** One line of an account's activity: an expense paid from it, or a transfer in or out of it. */
export interface ActivityItem {
  kind: 'expense' | 'income' | 'transfer_in' | 'transfer_out' | 'loan_withdrawal' | 'loan_repayment' | 'balance';
  /** The expense's, income's or transfer's id; for a balance entered, its date. */
  id: ID;
  date: ISODateString;
  /** The expense's or income's title, or the other account's name. */
  title: string;
  /** For a balance entered: the balance. */
  amount: number;
  /** Expense: its category. Income: its source. Transfer or balance: its note. */
  detail: string | null;
  /** The balance right after it (for what you owe: owed); null before the first balance. */
  balanceAfter: number | null;
  /** A balance entered: it minus what was expected; null for the first one. */
  unrecorded?: number | null;
}

/** Money moved between two of your accounts (a card bill paid, cash withdrawn…): not spending. */
export interface Transfer {
  id: ID;
  from: { id: ID; name: string; type: AccountType };
  to: { id: ID; name: string; type: AccountType };
  amount: number;
  date: ISODateString;
  note: string | null;
  createdAt: string;
}

export interface TransferInput {
  fromAccountId: ID;
  toAccountId: ID;
  amount: number;
  date: ISODateString;
  note: string | null;
}

/** "Update balances": several accounts' balances on one day. */
export interface BalancesInput {
  asOf: ISODateString;
  entries: { accountId: ID; balance: number; note?: string | null }[];
}

export interface NetWorthPoint {
  date: ISODateString;
  assets: number;
  liabilities: number;
  netWorth: number;
}

export interface NetWorth extends NetWorthPoint {
  /** Of `liabilities`: still owed on loans. */
  loans: number;
  /** Month ends, oldest first; the last point is today. */
  history: NetWorthPoint[];
}
