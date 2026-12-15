import { paths } from '@/app/router/paths';
import { DashboardView } from '@/features/dashboard';

export default function DashboardPage() {
  return (
    <DashboardView
      expensesPath={paths.expenses}
      incomePath={paths.income}
      subscriptionsPath={paths.subscriptions}
      billsPath={paths.bills}
      loansPath={paths.loans}
      accountsPath={paths.accounts}
    />
  );
}
