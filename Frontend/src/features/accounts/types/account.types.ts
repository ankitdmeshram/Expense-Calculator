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
