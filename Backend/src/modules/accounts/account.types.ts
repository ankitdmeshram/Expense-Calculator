import type { AccountType } from './account.table.js';

export type { AccountType };
export const ACCOUNT_TYPES = [
  'bank',
  'cash',
  'wallet',
  'deposit',
  'retirement',
  'investment',
  'gold',
  'property',
  'lent',
  'other_asset',
  'credit_card',
  'borrowed',
  'other_liability',
] as const;

/** Types whose balance is money owed. Their balance is stored as a positive number (what is owed). */
export const LIABILITY_TYPES: readonly AccountType[] = ['credit_card', 'borrowed', 'other_liability'];

export type AccountKind = 'asset' | 'liability';
export const kindOf = (type: AccountType): AccountKind => (LIABILITY_TYPES.includes(type) ? 'liability' : 'asset');

export interface AccountEntity {
  id: string;
  userId: string;
  name: string;
  type: AccountType;
  institution: string | null;
  includeInNetWorth: boolean;
  note: string | null;
  archivedAt: Date | null;
  createdAt: Date;
}

/** One balance the user entered. */
export interface BalanceEntry {
  accountId: string;
  /** 'YYYY-MM-DD' */
  asOf: string;
  balance: number;
  note: string | null;
}

/** Shape returned by the API: the account, its side, and its latest two balances. */
export type PublicAccount = Omit<AccountEntity, 'userId'> & {
  kind: AccountKind;
  /** Latest balance entered; null if none (only possible after its entries were deleted). */
  balance: number | null;
  /** 'YYYY-MM-DD' of `balance`. */
  balanceDate: string | null;
  /** The balance entered before that one, to show the change; null if there is none. */
  previousBalance: number | null;
  previousDate: string | null;
  /** How many balances were entered. */
  entries: number;
};

/** Every editable field. */
export interface AccountData {
  name: string;
  type: AccountType;
  institution: string | null;
  includeInNetWorth: boolean;
  note: string | null;
}

/** Net worth on one day: what is owned, what is owed (loans included), and the difference. */
export interface NetWorthPoint {
  /** 'YYYY-MM-DD' */
  date: string;
  assets: number;
  liabilities: number;
  netWorth: number;
}

export interface NetWorthSummary extends NetWorthPoint {
  /** Of `liabilities`: what is still owed on loans (from the loans being repaid). */
  loans: number;
  /** One point per month end, oldest first, the last one today. Starts at the first balance entered. */
  history: NetWorthPoint[];
}

export const MAX_ACCOUNTS = 200;
