import type { ID, Paginated } from '@/shared/types/common';
import type { Income, IncomeFilters, IncomeInput, IncomeSummary, ListIncomesParams } from '../types/income.types';

/** Contract every income implementation (HTTP, mock) must satisfy. Always the signed-in user's data. */
export interface IncomeService {
  list(params: ListIncomesParams, signal?: AbortSignal): Promise<Paginated<Income>>;
  /** From `from` to `to` (both included), by source, with the same number of days before. */
  summary(range: IncomeFilters & { from: string; to: string }, signal?: AbortSignal): Promise<IncomeSummary>;
  create(input: IncomeInput): Promise<Income>;
  update(id: ID, input: IncomeInput): Promise<Income>;
  remove(id: ID): Promise<void>;
}
