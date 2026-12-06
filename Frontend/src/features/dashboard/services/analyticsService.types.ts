import type { DateRange, SpendingSummary } from '../types/summary.types';

/** Contract every analytics implementation (HTTP, mock) must satisfy. Always the signed-in user's data. */
export interface AnalyticsService {
  summary(range: DateRange, signal?: AbortSignal): Promise<SpendingSummary>;
}
