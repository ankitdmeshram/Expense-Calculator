import { useQuery } from '@/shared/hooks/useQuery';
import { accountService } from '../services/accountService';

/** Net worth today and over the last `months` months; reloads on `refetch()`. */
export function useNetWorth(today: string, months = 12) {
  return useQuery(`net-worth:${today}:${months}`, (signal) => accountService.netWorth(today, months, signal));
}
