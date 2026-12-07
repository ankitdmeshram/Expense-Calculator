import type { UserRole } from '@/features/auth';
import { useQuery } from '@/shared/hooks/useQuery';
import { adminService } from '../services/adminService';
import type { UserStatus } from '../types/admin.types';

export interface UserFilters {
  search: string;
  role: UserRole | '';
  status: UserStatus | '';
}

/** A page of users; reloads when the filters change or `refetch()` is called. */
export function useAdminUsers(page: number, pageSize: number, { search, role, status }: UserFilters) {
  return useQuery(JSON.stringify(['admin-users', page, pageSize, search, role, status]), (signal) =>
    adminService.listUsers(
      { page, pageSize, search: search || undefined, role: role || undefined, status: status || undefined },
      signal,
    ),
  );
}
