import { useQuery } from '@/shared/hooks/useQuery';
import { expenseService } from '../services/expenseService';
import type { ExpenseFilters } from '../types/expense.types';

/** A page of the signed-in user's expenses; reloads on filter change or `refetch()`. */
export function useExpenses(page: number, pageSize: number, { categoryId, from, to, conditions }: ExpenseFilters = {}) {
  return useQuery(JSON.stringify(['expenses', page, pageSize, categoryId, from, to, conditions]), (signal) =>
    expenseService.list({ page, pageSize, categoryId: categoryId || undefined, from, to, conditions }, signal),
  );
}
