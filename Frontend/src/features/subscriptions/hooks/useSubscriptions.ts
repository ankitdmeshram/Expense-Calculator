import { useQuery } from '@/shared/hooks/useQuery';
import { subscriptionService } from '../services/subscriptionService';

/** All the signed-in user's subscriptions; reloads on `refetch()`. */
export function useSubscriptions() {
  return useQuery('subscriptions', (signal) => subscriptionService.list(signal));
}
