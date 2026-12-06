import { Navigate, Outlet, useLocation } from 'react-router';
import { paths } from '@/app/router/paths';
import { FullPageLoader } from '@/shared/components/FullPageLoader';
import { useAuth } from '../hooks/useAuth';

/** Wrap private routes. Sends guests to login and remembers where they were going. */
export function RequireAuth() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <FullPageLoader />;
  if (status === 'unauthenticated') {
    return <Navigate to={paths.login} replace state={{ from: location }} />;
  }
  return <Outlet />;
}
