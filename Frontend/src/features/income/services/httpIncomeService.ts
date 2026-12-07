import { httpClient } from '@/services/http/httpClient';
import type { Paginated } from '@/shared/types/common';
import type { Income, IncomeSummary } from '../types/income.types';
import type { IncomeService } from './incomeService.types';

const one = (id: string) => `/incomes/${encodeURIComponent(id)}`;

export const httpIncomeService: IncomeService = {
  list: (params, signal) => httpClient.get<Paginated<Income>>('/incomes', { query: { ...params }, signal }),
  summary: (range, signal) => httpClient.get<IncomeSummary>('/incomes/summary', { query: { ...range }, signal }),
  create: (input) => httpClient.post<Income>('/incomes', input),
  update: (id, input) => httpClient.put<Income>(one(id), input),
  remove: (id) => httpClient.delete<void>(one(id)),
};
