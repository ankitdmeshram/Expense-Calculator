import { useAccountOptions } from '@/features/accounts';
import { SubscriptionsView } from '@/features/subscriptions';

export default function SubscriptionsPage() {
  const accountOptions = useAccountOptions();
  return <SubscriptionsView accountOptions={accountOptions} />;
}
