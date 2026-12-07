import { useAccountOptions } from '@/features/accounts';
import { IncomeView } from '@/features/income';

export default function IncomePage() {
  const accountOptions = useAccountOptions();
  return <IncomeView accountOptions={accountOptions} />;
}
