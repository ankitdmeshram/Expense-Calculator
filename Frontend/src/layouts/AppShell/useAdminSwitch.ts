import type { SvgIconComponent } from '@mui/icons-material';
import AdminPanelSettingsOutlined from '@mui/icons-material/AdminPanelSettingsOutlined';
import ArrowBack from '@mui/icons-material/ArrowBack';
import { useLocation } from 'react-router';
import { paths } from '@/app/router/paths';
import { useAuth } from '@/features/auth';

export interface AdminSwitch {
  to: string;
  label: string;
  icon: SvgIconComponent;
  /** True while on /admin/*. */
  inAdmin: boolean;
}

/**
 * The link between the app and the admin area: "Admin" from the app, "Back to app" from /admin.
 * null for non-admins, so callers render nothing. (The server checks the role on every admin request;
 * hiding the link is only for a clean UI.)
 */
export function useAdminSwitch(): AdminSwitch | null {
  const { user } = useAuth();
  const { pathname } = useLocation();
  if (user?.role !== 'admin') return null;

  const inAdmin = pathname === paths.admin || pathname.startsWith(`${paths.admin}/`);
  return inAdmin
    ? { to: paths.dashboard, label: 'Back to app', icon: ArrowBack, inAdmin }
    : { to: paths.admin, label: 'Admin', icon: AdminPanelSettingsOutlined, inAdmin };
}
