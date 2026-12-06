import { AppShell } from '@/layouts/AppShell';
import { adminNav } from './navigation';

/** Frame for /admin/*: same shell as the app, with admin-only navigation. */
export function AdminLayout() {
  return <AppShell nav={adminNav} badge="Admin" />;
}
