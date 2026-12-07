import { httpClient } from '@/services/http/httpClient';
import type { Account, ActivityItem, BalanceEntry, NetWorth } from '../types/account.types';
import type { AccountService } from './accountService.types';

const one = (id: string) => `/accounts/${encodeURIComponent(id)}`;

export const httpAccountService: AccountService = {
  list: (today, signal) => httpClient.get<Account[]>(`/accounts?today=${today}`, { signal }),
  create: (input) => httpClient.post<Account>('/accounts', input),
  update: (id, input) => httpClient.put<Account>(one(id), input),
  remove: (id) => httpClient.delete<void>(one(id)),
  archive: (id) => httpClient.post<Account>(`${one(id)}/archive`),
  restore: (id) => httpClient.post<Account>(`${one(id)}/restore`),
  balances: (id, signal) => httpClient.get<BalanceEntry[]>(`${one(id)}/balances`, { signal }),
  saveBalances: (input) => httpClient.post<Account[]>('/accounts/balances', input),
  deleteBalance: (id, date) => httpClient.delete<Account>(`${one(id)}/balances/${date}`),
  expected: (asOf, signal) =>
    httpClient.get<Record<string, number | null>>(`/accounts/expected?asOf=${asOf}`, { signal }),
  activity: (id, signal) => httpClient.get<ActivityItem[]>(`${one(id)}/activity`, { signal }),
  netWorth: (today, months = 12, signal) =>
    httpClient.get<NetWorth>(`/accounts/net-worth?months=${months}&today=${today}`, { signal }),
};
