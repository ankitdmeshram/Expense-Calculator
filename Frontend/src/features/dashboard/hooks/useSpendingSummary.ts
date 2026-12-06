import { useQuery } from '@/shared/hooks/useQuery';
import { analyticsService } from '../services/analyticsService';
import type { DateRange } from '../types/summary.types';

/** The spending summary for a date range; reloads when the range changes or on `refetch()`. */
export function useSpendingSummary({ from, to }: DateRange) {
  return useQuery(`summary:${from}:${to}`, (signal) => analyticsService.summary({ from, to }, signal));
}
