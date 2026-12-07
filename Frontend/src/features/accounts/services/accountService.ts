import { env } from '@/config/env';
import { httpAccountService } from './httpAccountService';
import { mockAccountService } from './mockAccountService';
import type { AccountService } from './accountService.types';

export const accountService: AccountService = env.useMockApi ? mockAccountService : httpAccountService;
