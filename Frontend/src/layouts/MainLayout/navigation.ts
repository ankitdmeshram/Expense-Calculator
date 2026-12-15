import AccountBalanceOutlined from '@mui/icons-material/AccountBalanceOutlined';
import AccountBalanceWalletOutlined from '@mui/icons-material/AccountBalanceWalletOutlined';
import AutorenewOutlined from '@mui/icons-material/AutorenewOutlined';
import DashboardOutlined from '@mui/icons-material/DashboardOutlined';
import LabelOutlined from '@mui/icons-material/LabelOutlined';
import RequestQuoteOutlined from '@mui/icons-material/RequestQuoteOutlined';
import ReceiptLongOutlined from '@mui/icons-material/ReceiptLongOutlined';
import SavingsOutlined from '@mui/icons-material/SavingsOutlined';
import { paths } from '@/app/router/paths';
import type { NavSection } from '@/layouts/AppShell';

/** Main app navigation. Admin items live in AdminLayout, never here. */
export const appNav: NavSection[] = [
  {
    items: [
      { label: 'Dashboard', path: paths.dashboard, icon: DashboardOutlined },
      { label: 'Expenses', path: paths.expenses, icon: ReceiptLongOutlined },
      { label: 'Income', path: paths.income, icon: SavingsOutlined },
      { label: 'Subscriptions', path: paths.subscriptions, icon: AutorenewOutlined },
      { label: 'Bills', path: paths.bills, icon: RequestQuoteOutlined },
      { label: 'Loans & EMIs', path: paths.loans, icon: AccountBalanceOutlined },
      { label: 'Accounts', path: paths.accounts, icon: AccountBalanceWalletOutlined },
      { label: 'Categories', path: paths.categories, icon: LabelOutlined },
    ],
  },
];
