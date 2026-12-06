import { useQuery } from '@/shared/hooks/useQuery';
import { expenseService } from '../services/expenseService';

/** A page of the signed-in user's expenses; reloads on filter change or `refetch()`. */
export function useExpenses(page: number, pageSize: number, categoryId: string) {
  return useQuery(JSON.stringify(['expenses', page, pageSize, categoryId]), (signal) =>
    expenseService.list({ page, pageSize, categoryId: categoryId || undefined }, signal),
  );
}
