import { Navigate, Outlet } from 'react-router';
import { paths } from '@/app/router/paths';
import { useAuth } from '../hooks/useAuth';
import type { UserRole } from '../types/auth.types';

/**
 * Wrap routes that need a role (use inside <RequireAuth>). Others are sent to the dashboard.
 * This only hides UI; the backend enforces the same rule on every API call.
 */
export function RequireRole({ roles }: { roles: UserRole[] }) {
  const { user } = useAuth();
  if (!user || !roles.includes(user.role)) return <Navigate to={paths.dashboard} replace />;
  return <Outlet />;
}
