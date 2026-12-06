import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { HttpError } from '@/services/http/httpClient';
import { tokenStorage } from '@/services/storage/tokenStorage';
import { authService } from '../services/authService';
import type { AuthResponse, AuthStatus, User } from '../types/auth.types';
import { AuthContext, type AuthContextValue } from './authContext';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<AuthStatus>(() => (tokenStorage.get() ? 'loading' : 'unauthenticated'));

  // Restore the session from a stored token on first load.
  useEffect(() => {
    if (!tokenStorage.get()) return;
    let cancelled = false;
    authService
      .getCurrentUser()
      .then((u) => {
        if (cancelled) return;
        setUser(u);
        setStatus('authenticated');
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        // Only a rejected token ends the session. If the server is just unreachable,
        // keep the token so the next reload can restore the session.
        if (error instanceof HttpError && error.status === 401) tokenStorage.clear();
        setStatus('unauthenticated');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const startSession = useCallback(({ user: u, token }: AuthResponse) => {
    tokenStorage.set(token);
    setUser(u);
    setStatus('authenticated');
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      status,
      login: async (credentials) => startSession(await authService.login(credentials)),
      register: async (input) => startSession(await authService.register(input)),
      logout: async () => {
        await authService.logout();
        tokenStorage.clear();
        setUser(null);
        setStatus('unauthenticated');
      },
    }),
    [user, status, startSession],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}
