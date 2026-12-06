import type { UserRole } from '@/features/auth';
import { useQuery } from '@/shared/hooks/useQuery';
import { adminService } from '../services/adminService';

/** A page of users; reloads when the filters change or `refetch()` is called. */
export function useAdminUsers(page: number, pageSize: number, search: string, role: UserRole | '') {
  return useQuery(JSON.stringify(['admin-users', page, pageSize, search, role]), (signal) =>
    adminService.listUsers({ page, pageSize, search: search || undefined, role: role || undefined }, signal),
  );
}
