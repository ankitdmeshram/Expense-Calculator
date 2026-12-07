import { useQuery } from '@/shared/hooks/useQuery';
import { adminService } from '../services/adminService';

/** App-wide numbers for the admin dashboard. */
export function useAdminOverview() {
  return useQuery('admin-overview', (signal) => adminService.getOverview(signal));
}
