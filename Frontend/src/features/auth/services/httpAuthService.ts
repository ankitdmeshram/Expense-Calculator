import { httpClient } from '@/services/http/httpClient';
import type { AuthService } from './authService.types';
import type { AuthResponse, User } from '../types/auth.types';

/** Talks to the real backend. Expected endpoints are listed in ARCHITECTURE.md. */
export const httpAuthService: AuthService = {
  login: (credentials) => httpClient.post<AuthResponse>('/auth/login', credentials),
  register: (input) => httpClient.post<AuthResponse>('/auth/register', input),
  getCurrentUser: () => httpClient.get<User>('/auth/me'),
  logout: async () => {
    await httpClient.post<void>('/auth/logout').catch(() => undefined);
  },
};
