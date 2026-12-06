/**
 * Public API of the auth feature.
 * Code outside this folder must import from '@/features/auth' only.
 */
export { AuthProvider } from './context/AuthProvider';
export { useAuth } from './hooks/useAuth';
export { RequireAuth } from './components/RequireAuth';
export { GuestOnly } from './components/GuestOnly';
export { RequireRole } from './components/RequireRole';
export { LoginForm } from './components/LoginForm';
export { RegisterForm } from './components/RegisterForm';
export type { User, UserRole, AuthStatus, LoginCredentials, RegisterInput } from './types/auth.types';
