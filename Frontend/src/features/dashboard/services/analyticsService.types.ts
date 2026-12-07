import type { ConditionSet } from '@/features/expenses';
import type { DateRange, SpendingSummary } from '../types/summary.types';

/** Contract every analytics implementation (HTTP, mock) must satisfy. Always the signed-in user's data. */
export interface AnalyticsService {
  /** Only expenses matching `conditions` count, in the previous period too. */
  summary(range: DateRange, conditions: ConditionSet, signal?: AbortSignal): Promise<SpendingSummary>;
}
