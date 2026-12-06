import type { AuthResponse, LoginCredentials, RegisterInput, User } from '../types/auth.types';

/** Contract every auth implementation (HTTP, mock, …) must satisfy. */
export interface AuthService {
  login(credentials: LoginCredentials): Promise<AuthResponse>;
  register(input: RegisterInput): Promise<AuthResponse>;
  /** Resolves the user for the stored token; rejects if the token is invalid. */
  getCurrentUser(): Promise<User>;
  logout(): Promise<void>;
}
