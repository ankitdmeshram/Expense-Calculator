import { useQuery } from '@/shared/hooks/useQuery';
import { accountService } from '../services/accountService';

/** All the signed-in user's accounts (archived ones last); reloads on `refetch()`. */
export function useAccounts() {
  return useQuery('accounts', (signal) => accountService.list(signal));
}
