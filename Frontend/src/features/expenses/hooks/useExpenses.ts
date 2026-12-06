import { useQuery } from '@/shared/hooks/useQuery';
import { expenseService } from '../services/expenseService';
import type { ExpenseCategory } from '../types/expense.types';

/** A page of the signed-in user's expenses; reloads on filter change or `refetch()`. */
export function useExpenses(page: number, pageSize: number, category: ExpenseCategory | '') {
  return useQuery(JSON.stringify(['expenses', page, pageSize, category]), (signal) =>
    expenseService.list({ page, pageSize, category: category || undefined }, signal),
  );
}
