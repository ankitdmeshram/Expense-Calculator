import { env } from '@/config/env';
import type { ExpenseService } from './expenseService.types';
import { httpExpenseService } from './httpExpenseService';
import { mockExpenseService } from './mockExpenseService';

export const expenseService: ExpenseService = env.useMockApi ? mockExpenseService : httpExpenseService;
