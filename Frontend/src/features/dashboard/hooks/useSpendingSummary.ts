import type { ConditionSet } from '@/features/expenses';
import { useQuery } from '@/shared/hooks/useQuery';
import { analyticsService } from '../services/analyticsService';
import type { DateRange } from '../types/summary.types';

/** The spending summary for a date range and filter; reloads when either changes or on `refetch()`. */
export function useSpendingSummary({ from, to }: DateRange, conditions: ConditionSet) {
  return useQuery(JSON.stringify(['summary', from, to, conditions]), (signal) =>
    analyticsService.summary({ from, to }, conditions, signal),
  );
}
