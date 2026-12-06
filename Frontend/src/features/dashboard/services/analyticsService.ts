import { env } from '@/config/env';
import type { AnalyticsService } from './analyticsService.types';
import { httpAnalyticsService } from './httpAnalyticsService';
import { mockAnalyticsService } from './mockAnalyticsService';

export const analyticsService: AnalyticsService = env.useMockApi ? mockAnalyticsService : httpAnalyticsService;
