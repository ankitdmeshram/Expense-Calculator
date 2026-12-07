import type { PageParams } from '../../shared/types/pagination.js';

export const USER_ROLES = ['user', 'admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

/** Full user record, including the password hash. Never send this to a client. */
export interface UserEntity {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  /** Set when an admin disabled the account: it can't sign in and its tokens stop working. */
  disabledAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

/** Safe shape returned by the API. */
export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: Date;
}

/** What admins see: the public user plus account status. */
export interface AdminUser extends PublicUser {
  disabledAt: Date | null;
}

export const USER_STATUSES = ['active', 'disabled'] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

export interface CreateUserData {
  name: string;
  email: string;
  passwordHash: string;
}

export interface ListUsersParams extends PageParams {
  search?: string;
  role?: UserRole;
  status?: UserStatus;
}

export const toPublicUser = ({ id, name, email, role, createdAt }: UserEntity): PublicUser => ({
  id,
  name,
  email,
  role,
  createdAt,
});

export const toAdminUser = (user: UserEntity): AdminUser => ({ ...toPublicUser(user), disabledAt: user.disabledAt });
