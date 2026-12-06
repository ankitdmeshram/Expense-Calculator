import type { UserRole } from '@/features/auth';
import { httpClient } from '@/services/http/httpClient';
import type { Paginated } from '@/shared/types/common';
import type { AdminUser, ListUsersParams } from '../types/admin.types';

/**
 * Admin API (backend: /api/admin, admin-only). There is no mock version: the mock
 * auth service never creates admins, so this is only reachable with the real backend.
 */
export const adminService = {
  listUsers: (params: ListUsersParams, signal?: AbortSignal) =>
    httpClient.get<Paginated<AdminUser>>('/admin/users', { query: { ...params }, signal }),

  updateRole: (id: string, role: UserRole) => httpClient.patch<AdminUser>(`/admin/users/${id}/role`, { role }),

  deleteUser: (id: string) => httpClient.delete<void>(`/admin/users/${id}`),
};
