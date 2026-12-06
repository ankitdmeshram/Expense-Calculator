import type { SvgIconComponent } from '@mui/icons-material';
import DashboardOutlined from '@mui/icons-material/DashboardOutlined';
import ReceiptLongOutlined from '@mui/icons-material/ReceiptLongOutlined';
import { paths } from '@/app/router/paths';

export interface NavItem {
  label: string;
  path: string;
  icon: SvgIconComponent;
}

export const navItems: NavItem[] = [
  { label: 'Dashboard', path: paths.dashboard, icon: DashboardOutlined },
  { label: 'Expenses', path: paths.expenses, icon: ReceiptLongOutlined },
];
