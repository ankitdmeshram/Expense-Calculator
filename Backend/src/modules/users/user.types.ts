export const USER_ROLES = ['user', 'admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

/** Full user record, including the password hash. Never send this to a client. */
export interface UserEntity {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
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

export interface CreateUserData {
  name: string;
  email: string;
  passwordHash: string;
}

export interface ListUsersParams {
  page: number;
  pageSize: number;
  search?: string;
  role?: UserRole;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export const toPublicUser = ({ id, name, email, role, createdAt }: UserEntity): PublicUser => ({
  id,
  name,
  email,
  role,
  createdAt,
});
