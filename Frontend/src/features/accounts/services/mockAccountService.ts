import { HttpError } from '@/services/http/httpClient';
import { tokenStorage } from '@/services/storage/tokenStorage';
import { shiftBillingDate } from '@/shared/utils/dueDates';
import type { Account, AccountInput, BalanceEntry, NetWorthPoint } from '../types/account.types';
import { ACCOUNT_TYPE_KEYS, kindOf, total } from '../utils/accounts';
import type { AccountService } from './accountService.types';

/**
 * In-browser stand-in for the backend (VITE_USE_MOCK_API=true). Development/demo only.
 * Net worth here leaves loans out (the backend adds what is still owed on them).
 */
const delay = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));

type Stored = AccountInput & { id: string; archivedAt: string | null; createdAt: string };
interface Store {
  accounts: Stored[];
  balances: BalanceEntry[];
}

function key(): string {
  const token = tokenStorage.get();
  if (!token) throw new HttpError(401, 'Authentication required');
  return `ea.mock.accounts.${token}`;
}
const read = (): Store => JSON.parse(localStorage.getItem(key()) ?? '{"accounts":[],"balances":[]}') as Store;
const write = (store: Store) => localStorage.setItem(key(), JSON.stringify(store));

const newestFirst = (a: BalanceEntry, b: BalanceEntry) => b.asOf.localeCompare(a.asOf);

function toAccount(s: Stored, balances: BalanceEntry[]): Account {
  const own = balances.filter((b) => b.accountId === s.id).sort(newestFirst);
  return {
    ...s,
    kind: kindOf(s.type),
    balance: own[0]?.balance ?? null,
    balanceDate: own[0]?.asOf ?? null,
    previousBalance: own[1]?.balance ?? null,
    previousDate: own[1]?.asOf ?? null,
    entries: own.length,
    // The mock doesn't apply expenses or transfers: the live balance is the latest one entered.
    liveBalance: own[0]?.balance ?? null,
    since: { moneyIn: 0, moneyOut: 0, count: 0 },
  };
}

const order = (a: Account, b: Account) =>
  Number(!!a.archivedAt) - Number(!!b.archivedAt) ||
  ACCOUNT_TYPE_KEYS.indexOf(a.type) - ACCOUNT_TYPE_KEYS.indexOf(b.type) ||
  a.name.localeCompare(b.name);

function find(store: Store, id: string): Stored {
  const s = store.accounts.find((a) => a.id === id);
  if (!s) throw new HttpError(404, 'Account not found');
  return s;
}

function checkName(store: Store, name: string, exceptId?: string) {
  const taken = store.accounts.find((a) => a.id !== exceptId && a.name.toLowerCase() === name.toLowerCase());
  if (taken) throw new HttpError(409, `You already have an account called “${name}”`);
}

const one = (store: Store, id: string) => toAccount(find(store, id), store.balances);

function pointOn(date: string, store: Store): NetWorthPoint {
  const assets: number[] = [];
  const liabilities: number[] = [];
  for (const a of store.accounts) {
    if (!a.includeInNetWorth || (a.archivedAt && a.archivedAt.slice(0, 10) <= date)) continue;
    const entry = store.balances.filter((b) => b.accountId === a.id && b.asOf <= date).sort(newestFirst)[0];
    if (entry) (kindOf(a.type) === 'liability' ? liabilities : assets).push(entry.balance);
  }
  const owned = total(assets);
  const owed = total(liabilities);
  return { date, assets: owned, liabilities: owed, netWorth: total([owned, -owed]) };
}

export const mockAccountService: AccountService = {
  async list() {
    await delay();
    const store = read();
    return store.accounts.map((a) => toAccount(a, store.balances)).sort(order);
  },

  async create({ balance, balanceDate, ...input }) {
    await delay();
    const store = read();
    checkName(store, input.name);
    const s: Stored = { ...input, id: crypto.randomUUID(), archivedAt: null, createdAt: new Date().toISOString() };
    store.accounts.push(s);
    store.balances.push({ accountId: s.id, asOf: balanceDate, balance, note: null, expected: null });
    write(store);
    return one(store, s.id);
  },

  async update(id, input) {
    await delay();
    const store = read();
    find(store, id);
    checkName(store, input.name, id);
    store.accounts = store.accounts.map((a) => (a.id === id ? { ...a, ...input } : a));
    write(store);
    return one(store, id);
  },

  async remove(id) {
    await delay();
    const store = read();
    find(store, id);
    write({
      accounts: store.accounts.filter((a) => a.id !== id),
      balances: store.balances.filter((b) => b.accountId !== id),
    });
  },

  async archive(id) {
    await delay();
    const store = read();
    find(store, id).archivedAt = new Date().toISOString();
    write(store);
    return one(store, id);
  },

  async restore(id) {
    await delay();
    const store = read();
    find(store, id).archivedAt = null;
    write(store);
    return one(store, id);
  },

  async balances(id) {
    await delay();
    const store = read();
    find(store, id);
    const own = store.balances.filter((b) => b.accountId === id).sort(newestFirst);
    return own.map((b, i) => ({ ...b, expected: own[i + 1]?.balance ?? null }));
  },

  async expected(asOf) {
    await delay();
    const store = read();
    return Object.fromEntries(
      store.accounts
        .filter((a) => !a.archivedAt)
        .map((a) => [
          a.id,
          store.balances.filter((b) => b.accountId === a.id && b.asOf < asOf).sort(newestFirst)[0]?.balance ?? null,
        ]),
    );
  },

  async activity() {
    await delay();
    return [];
  },

  async saveBalances({ asOf, entries }) {
    await delay();
    const store = read();
    for (const e of entries) {
      if (find(store, e.accountId).archivedAt) {
        throw new HttpError(422, 'Validation failed', {
          details: { entries: ['An account was deleted or archived. Reload and try again.'] },
        });
      }
      store.balances = store.balances.filter((b) => !(b.accountId === e.accountId && b.asOf === asOf));
      store.balances.push({ accountId: e.accountId, asOf, balance: e.balance, note: e.note ?? null, expected: null });
    }
    write(store);
    return store.accounts.map((a) => toAccount(a, store.balances)).sort(order);
  },

  async deleteBalance(id, date) {
    await delay();
    const store = read();
    find(store, id);
    const own = store.balances.filter((b) => b.accountId === id);
    if (!own.some((b) => b.asOf === date)) throw new HttpError(404, 'No balance on that day');
    if (own.length === 1) {
      throw new HttpError(409, 'This is its only balance. Enter another one first, or delete the account.');
    }
    store.balances = store.balances.filter((b) => !(b.accountId === id && b.asOf === date));
    write(store);
    return one(store, id);
  },

  async netWorth(today, months = 12) {
    await delay();
    const store = read();
    const first = store.balances.map((b) => b.asOf).sort()[0];
    const dates: string[] = [];
    for (let back = months - 1; back >= 1; back--) {
      const end = shiftBillingDate(`${today.slice(0, 7)}-01`, -back, 31);
      if (first && end.slice(0, 7) >= first.slice(0, 7)) dates.push(end);
    }
    const history = [...dates, today].map((d) => pointOn(d, store));
    return { ...history.at(-1)!, loans: 0, history };
  },
};
