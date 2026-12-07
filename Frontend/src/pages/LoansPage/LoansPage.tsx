import { useAccountOptions } from '@/features/accounts';
import { LoansView } from '@/features/loans';

export default function LoansPage() {
  const accountOptions = useAccountOptions();
  return <LoansView accountOptions={accountOptions} />;
}
