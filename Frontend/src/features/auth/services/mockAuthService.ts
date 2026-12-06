import type { AuthService } from './authService.types';
import type { User } from '../types/auth.types';
import { HttpError } from '@/services/http/httpClient';
import { tokenStorage } from '@/services/storage/tokenStorage';

/**
 * In-browser stand-in for the backend, for development only.
 * Users are kept in localStorage; passwords are stored as SHA-256 hashes.
 * NOT secure — real auth must happen on the server.
 */
const USERS_KEY = 'ea.mock.users';
const TOKEN_PREFIX = 'mock-token.';

interface StoredUser extends Omit<User, 'role'> {
  role?: User['role'];
  passwordHash: string;
}

const delay = (ms = 400) => new Promise((resolve) => setTimeout(resolve, ms));

const readUsers = (): StoredUser[] => JSON.parse(localStorage.getItem(USERS_KEY) ?? '[]') as StoredUser[];
const writeUsers = (users: StoredUser[]) => localStorage.setItem(USERS_KEY, JSON.stringify(users));

async function hash(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

const toPublicUser = ({ id, name, email, role }: StoredUser): User => ({ id, name, email, role: role ?? 'user' });
const issueToken = (user: StoredUser) => ({ user: toPublicUser(user), token: TOKEN_PREFIX + user.id });

export const mockAuthService: AuthService = {
  async login({ email, password }) {
    await delay();
    const user = readUsers().find((u) => u.email === email.toLowerCase());
    if (!user || user.passwordHash !== (await hash(password))) {
      throw new Error('Invalid email or password');
    }
    return issueToken(user);
  },

  async register({ name, email, password }) {
    await delay();
    const users = readUsers();
    const normalizedEmail = email.toLowerCase();
    if (users.some((u) => u.email === normalizedEmail)) {
      throw new Error('An account with this email already exists');
    }
    const user: StoredUser = {
      id: crypto.randomUUID(),
      name,
      email: normalizedEmail,
      role: 'user',
      passwordHash: await hash(password),
    };
    writeUsers([...users, user]);
    return issueToken(user);
  },

  async getCurrentUser() {
    await delay(150);
    const token = tokenStorage.get();
    const user = token?.startsWith(TOKEN_PREFIX)
      ? readUsers().find((u) => u.id === token.slice(TOKEN_PREFIX.length))
      : undefined;
    if (!user) throw new HttpError(401, 'Session expired');
    return toPublicUser(user);
  },

  async logout() {
    await delay(100);
  },
};
