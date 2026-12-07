import AdminPanelSettingsOutlined from '@mui/icons-material/AdminPanelSettingsOutlined';
import ArrowBack from '@mui/icons-material/ArrowBack';
import DashboardOutlined from '@mui/icons-material/DashboardOutlined';
import HistoryOutlined from '@mui/icons-material/HistoryOutlined';
import { paths } from '@/app/router/paths';
import type { NavSection } from '@/layouts/AppShell';

/** Navigation shown only inside /admin/*. Add admin pages here. */
export const adminNav: NavSection[] = [
  {
    title: 'Admin',
    items: [
      { label: 'Dashboard', path: paths.admin, icon: DashboardOutlined },
      { label: 'Users', path: paths.adminUsers, icon: AdminPanelSettingsOutlined },
      { label: 'Audit log', path: paths.adminAuditLog, icon: HistoryOutlined },
    ],
  },
  {
    items: [{ label: 'Back to app', path: paths.dashboard, icon: ArrowBack }],
  },
];
