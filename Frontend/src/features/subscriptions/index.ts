/**
 * Public API of the subscriptions feature.
 * Code outside this folder must import from '@/features/subscriptions' only,
 * never from its internal files.
 */
export { SubscriptionsView } from './components/SubscriptionsView';
export { UpcomingBillsCard } from './components/UpcomingBillsCard';
export { useSubscriptions } from './hooks/useSubscriptions';
export type { Subscription, SubscriptionStatus } from './types/subscription.types';
