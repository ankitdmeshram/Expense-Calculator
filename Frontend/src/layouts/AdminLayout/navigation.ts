import AdminPanelSettingsOutlined from '@mui/icons-material/AdminPanelSettingsOutlined';
import ArrowBack from '@mui/icons-material/ArrowBack';
import { paths } from '@/app/router/paths';
import type { NavSection } from '@/layouts/AppShell';

/** Navigation shown only inside /admin/*. Add admin pages here. */
export const adminNav: NavSection[] = [
  {
    title: 'Admin',
    items: [{ label: 'Users', path: paths.adminUsers, icon: AdminPanelSettingsOutlined }],
  },
  {
    items: [{ label: 'Back to app', path: paths.dashboard, icon: ArrowBack }],
  },
];
