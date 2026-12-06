import { Navigate, Outlet } from 'react-router';
import { paths } from '@/app/router/paths';
import { FullPageLoader } from '@/shared/components/FullPageLoader';
import { useAuth } from '../hooks/useAuth';

/** Wrap login/register. Signed-in users are sent to the dashboard. */
export function GuestOnly() {
  const { status } = useAuth();

  if (status === 'loading') return <FullPageLoader />;
  if (status === 'authenticated') return <Navigate to={paths.dashboard} replace />;
  return <Outlet />;
}
