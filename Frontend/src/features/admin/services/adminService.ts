import type { UserRole } from '@/features/auth';
import { httpClient } from '@/services/http/httpClient';
import type { Paginated } from '@/shared/types/common';
import type { AdminOverview, AdminUser, AuditEntry, ListUsersParams, UserStatus } from '../types/admin.types';

/**
 * Admin API (backend: /api/admin, admin-only). There is no mock version: the mock
 * auth service never creates admins, so this is only reachable with the real backend.
 */
export const adminService = {
  getOverview: (signal?: AbortSignal) => httpClient.get<AdminOverview>('/admin/overview', { signal }),

  listUsers: (params: ListUsersParams, signal?: AbortSignal) =>
    httpClient.get<Paginated<AdminUser>>('/admin/users', { query: { ...params }, signal }),

  updateRole: (id: string, role: UserRole) => httpClient.patch<AdminUser>(`/admin/users/${id}/role`, { role }),

  updateStatus: (id: string, status: UserStatus) =>
    httpClient.patch<AdminUser>(`/admin/users/${id}/status`, { status }),

  deleteUser: (id: string) => httpClient.delete<void>(`/admin/users/${id}`),

  listAuditLog: (params: { page: number; pageSize: number }, signal?: AbortSignal) =>
    httpClient.get<Paginated<AuditEntry>>('/admin/audit-log', { query: { ...params }, signal }),
};
