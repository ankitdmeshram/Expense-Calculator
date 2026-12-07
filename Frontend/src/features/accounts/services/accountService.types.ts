import type { ID, ISODateString } from '@/shared/types/common';
import type {
  Account,
  AccountCreateInput,
  AccountInput,
  BalanceEntry,
  BalancesInput,
  NetWorth,
} from '../types/account.types';

/** Contract every accounts implementation (HTTP, mock) must satisfy. Always the signed-in user's data. */
export interface AccountService {
  list(signal?: AbortSignal): Promise<Account[]>;
  create(input: AccountCreateInput): Promise<Account>;
  update(id: ID, input: AccountInput): Promise<Account>;
  remove(id: ID): Promise<void>;
  archive(id: ID): Promise<Account>;
  restore(id: ID): Promise<Account>;
  /** Every balance entered for the account, newest first. */
  balances(id: ID, signal?: AbortSignal): Promise<BalanceEntry[]>;
  /** Enters balances on one day; returns every account, updated. */
  saveBalances(input: BalancesInput): Promise<Account[]>;
  deleteBalance(id: ID, date: ISODateString): Promise<Account>;
  /** Net worth today (loans included) and at each of the last `months` month ends. */
  netWorth(today: ISODateString, months?: number, signal?: AbortSignal): Promise<NetWorth>;
}
