import { env } from '@/config/env';
import { httpLoanService } from './httpLoanService';
import { mockLoanService } from './mockLoanService';
import type { LoanService } from './loanService.types';

export const loanService: LoanService = env.useMockApi ? mockLoanService : httpLoanService;
