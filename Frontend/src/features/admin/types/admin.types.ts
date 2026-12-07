import type { User, UserRole } from '@/features/auth';
import type { ISODateString } from '@/shared/types/common';

export type UserStatus = 'active' | 'disabled';

/** User as returned by the admin API. */
export interface AdminUser extends User {
  createdAt: ISODateString;
  /** Set while an admin has disabled the account. */
  disabledAt: ISODateString | null;
}

export interface ListUsersParams {
  page: number; // 1-based
  pageSize: number;
  search?: string;
  role?: UserRole;
  status?: UserStatus;
}

export type AuditAction = 'user.role_changed' | 'user.disabled' | 'user.enabled' | 'user.deleted';

/** One admin action from the audit log. */
export interface AuditEntry {
  id: string;
  actorId: string | null;
  actorEmail: string;
  action: AuditAction;
  targetId: string | null;
  targetEmail: string | null;
  details: Record<string, unknown> | null;
  createdAt: ISODateString;
}

/** A count in the last 30 days and in the 30 days before. */
export interface Trend {
  current: number;
  previous: number;
}

/** App-wide numbers for the admin dashboard (GET /admin/overview). */
export interface AdminOverview {
  users: { total: number; admins: number; disabled: number };
  newUsers: Trend;
  activeUsers: Trend;
  entries: Trend;
  /** Last 12 weeks, oldest first; weeks start on Monday (UTC). */
  signupsByWeek: { weekStart: string; count: number }[];
  generatedAt: ISODateString;
}
