const TOKEN_KEY = 'ea.auth.token';

/** Persists the auth token. Lives below features so httpClient can read it too. */
export const tokenStorage = {
  get: (): string | null => localStorage.getItem(TOKEN_KEY),
  set: (token: string): void => localStorage.setItem(TOKEN_KEY, token),
  clear: (): void => localStorage.removeItem(TOKEN_KEY),
};
