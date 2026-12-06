import { env } from '@/config/env';
import type { AuthService } from './authService.types';
import { httpAuthService } from './httpAuthService';
import { mockAuthService } from './mockAuthService';

/** The rest of the app uses this; which implementation it gets is an env decision. */
export const authService: AuthService = env.useMockApi ? mockAuthService : httpAuthService;
