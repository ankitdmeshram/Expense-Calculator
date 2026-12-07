import { env } from '@/config/env';
import { httpIncomeService } from './httpIncomeService';
import type { IncomeService } from './incomeService.types';
import { mockIncomeService } from './mockIncomeService';

export const incomeService: IncomeService = env.useMockApi ? mockIncomeService : httpIncomeService;
