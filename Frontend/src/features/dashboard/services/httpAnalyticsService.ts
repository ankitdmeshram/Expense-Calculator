import { httpClient } from '@/services/http/httpClient';
import type { SpendingSummary } from '../types/summary.types';
import type { AnalyticsService } from './analyticsService.types';

export const httpAnalyticsService: AnalyticsService = {
  summary: (range, signal) => httpClient.get<SpendingSummary>('/analytics/summary', { query: { ...range }, signal }),
};
