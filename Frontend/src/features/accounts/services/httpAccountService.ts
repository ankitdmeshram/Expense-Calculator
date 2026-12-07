import { httpClient } from '@/services/http/httpClient';
import type { Account, BalanceEntry, NetWorth } from '../types/account.types';
import type { AccountService } from './accountService.types';

const one = (id: string) => `/accounts/${encodeURIComponent(id)}`;

export const httpAccountService: AccountService = {
  list: (signal) => httpClient.get<Account[]>('/accounts', { signal }),
  create: (input) => httpClient.post<Account>('/accounts', input),
  update: (id, input) => httpClient.put<Account>(one(id), input),
  remove: (id) => httpClient.delete<void>(one(id)),
  archive: (id) => httpClient.post<Account>(`${one(id)}/archive`),
  restore: (id) => httpClient.post<Account>(`${one(id)}/restore`),
  balances: (id, signal) => httpClient.get<BalanceEntry[]>(`${one(id)}/balances`, { signal }),
  saveBalances: (input) => httpClient.post<Account[]>('/accounts/balances', input),
  deleteBalance: (id, date) => httpClient.delete<Account>(`${one(id)}/balances/${date}`),
  netWorth: (today, months = 12, signal) =>
    httpClient.get<NetWorth>(`/accounts/net-worth?months=${months}&today=${today}`, { signal }),
};
