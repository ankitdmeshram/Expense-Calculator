/**
 * Public API of the admin feature.
 * Code outside this folder must import from '@/features/admin' only.
 */
export { AdminDashboardView } from './components/AdminDashboardView';
export { AuditLogView } from './components/AuditLogView';
export { UsersManager } from './components/UsersManager';
export type { AdminOverview, AdminUser, AuditEntry, ListUsersParams, UserStatus } from './types/admin.types';
