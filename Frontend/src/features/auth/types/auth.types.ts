import type { ID } from '@/shared/types/common';

export type UserRole = 'user' | 'admin';

export interface User {
  id: ID;
  name: string;
  email: string;
  role: UserRole;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

/** What the backend returns from /auth/login and /auth/register. */
export interface AuthResponse {
  user: User;
  token: string;
}

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';
