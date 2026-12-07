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
  /**
   * When it was last saved (read back from the database). Money recorded on its day after this moved after it;
   * missing: it covers its whole day.
   */
  enteredAt?: Date;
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
  /**
   * Today's balance: the latest one entered, plus what moved after that day (expenses paid from it, transfers).
   * Equal to `balance` when nothing moved. For a liability: what is owed now.
   */
  liveBalance: number | null;
  /** What moved after `balanceDate` (up to today), in the direction of the account's money. */
  since: Movements;
};

/** Money that moved in and out of an account: transfers in; expenses paid from it and transfers out. */
export interface Movements {
  moneyIn: number;
  moneyOut: number;
  count: number;
}

/**
 * One movement of money, from the account's point of view: + came in, − went out (for a liability these are
 * flipped when applied: spending on a card raises what is owed).
 */
export interface Flow {
  accountId: string;
  /** 'YYYY-MM-DD' */
  date: string;
  delta: number;
  /** When it was recorded: on the day of a balance, decides whether it came before or after it. */
  at: Date;
}

/** A balance entered, with what the app expected that day (the previous balance plus what moved since). */
export type BalanceWithExpected = BalanceEntry & {
  /** Null for the first balance. `balance − expected` is money that moved without being recorded. */
  expected: number | null;
};

/** A movement of money in one account, as recorded: an expense paid from it, income into it, a transfer. */
export interface FlowItem {
  kind: 'expense' | 'income' | 'transfer_in' | 'transfer_out' | 'loan_withdrawal' | 'loan_repayment';
  /** The expense's, income's or transfer's id. */
  id: string;
  /** 'YYYY-MM-DD' */
  date: string;
  /** The expense's or income's title, the other account's name, or the loan's name. */
  title: string;
  amount: number;
  /** Expense: its category's name. Income: its source. Transfer, loan withdrawal/repayment: its note. */
  detail: string | null;
}

/** A movement with when it was recorded (see `Flow.at`). */
export type TimedFlowItem = FlowItem & { at: Date };

/**
 * One line of an account's activity: a movement of money, or a balance the user entered (`kind: 'balance'`, `id`
 * its date, `amount` the balance, `detail` its note).
 */
export interface ActivityItem extends Omit<FlowItem, 'kind'> {
  kind: FlowItem['kind'] | 'balance';
  /** The account's balance right after it (for a liability: what is owed); null before its first balance. */
  balanceAfter: number | null;
  /** Only for a balance entered: it minus what the app expected (null: the first balance). */
  unrecorded?: number | null;
}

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
