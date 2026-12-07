import { useAccountOptions } from '@/features/accounts';
import { ExpensesView } from '@/features/expenses';

export default function ExpensesPage() {
  const accountOptions = useAccountOptions();
  return <ExpensesView accountOptions={accountOptions} />;
}
