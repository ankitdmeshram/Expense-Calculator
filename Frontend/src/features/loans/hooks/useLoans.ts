import { useQuery } from '@/shared/hooks/useQuery';
import { loanService } from '../services/loanService';

/** All the signed-in user's loans; reloads on `refetch()`. */
export function useLoans() {
  return useQuery('loans', (signal) => loanService.list(signal));
}
