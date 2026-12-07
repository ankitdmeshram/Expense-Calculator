import { httpClient } from '@/services/http/httpClient';
import type { Paginated } from '@/shared/types/common';
import { conditionQuery } from '../conditions/conditions';
import type { Expense } from '../types/expense.types';
import type { ExpenseService } from './expenseService.types';

export const httpExpenseService: ExpenseService = {
  list: ({ conditions, ...params }, signal) =>
    httpClient.get<Paginated<Expense>>('/expenses', {
      query: { ...params, ...(conditions && conditionQuery(conditions)) },
      signal,
    }),
  create: (input) => httpClient.post<Expense>('/expenses', input),
  update: (id, input) => httpClient.put<Expense>(`/expenses/${encodeURIComponent(id)}`, input),
  remove: (id) => httpClient.delete<void>(`/expenses/${encodeURIComponent(id)}`),
};
