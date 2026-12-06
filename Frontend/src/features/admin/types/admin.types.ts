import type { User, UserRole } from '@/features/auth';
import type { ISODateString } from '@/shared/types/common';

/** User as returned by the admin API. */
export interface AdminUser extends User {
  createdAt: ISODateString;
}

export interface ListUsersParams {
  page: number; // 1-based
  pageSize: number;
  search?: string;
  role?: UserRole;
}
