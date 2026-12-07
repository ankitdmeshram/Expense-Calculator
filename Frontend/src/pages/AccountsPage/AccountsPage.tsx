import { paths } from '@/app/router/paths';
import { AccountsView } from '@/features/accounts';

export default function AccountsPage() {
  return <AccountsView loansPath={paths.loans} />;
}
