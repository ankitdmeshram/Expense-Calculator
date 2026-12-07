import { useQuery } from '@/shared/hooks/useQuery';
import type { DateRange } from '@/shared/types/common';
import { incomeService } from '../services/incomeService';

/** Income over `range` by source, with the period before; `reloadToken` changes force a reload. */
export function useIncomeSummary({ from, to }: DateRange, reloadToken = 0) {
  return useQuery(JSON.stringify(['income-summary', from, to, reloadToken]), (signal) =>
    incomeService.summary({ from, to }, signal),
  );
}
