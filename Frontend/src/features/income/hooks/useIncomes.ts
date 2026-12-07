import { useQuery } from '@/shared/hooks/useQuery';
import { incomeService } from '../services/incomeService';
import type { IncomeFilters } from '../types/income.types';

/** A page of the signed-in user's income; reloads on filter change or `refetch()`. */
export function useIncomes(page: number, pageSize: number, filters: IncomeFilters) {
  return useQuery(JSON.stringify(['incomes', page, pageSize, filters]), (signal) =>
    incomeService.list({ page, pageSize, ...filters }, signal),
  );
}
