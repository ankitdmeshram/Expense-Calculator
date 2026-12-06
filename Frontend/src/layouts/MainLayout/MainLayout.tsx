import { AppShell } from '@/layouts/AppShell';
import { appNav } from './navigation';

export function MainLayout() {
  return <AppShell nav={appNav} />;
}
