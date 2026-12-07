import { rangeError } from '@/shared/components/PeriodSelect';
import { readConditionSet, writeConditionSet } from '../conditions/conditions';
import type { ExpenseFilters } from '../types/expense.types';

/**
 * The Expenses page keeps its filters in the URL — `?category=food&from=2026-12-01&to=2026-12-07&where=amount.gt.500` —
 * so other screens (the dashboard) can link to a filtered list, and reload/back keep it.
 */
const PARAM = { categoryId: 'category', from: 'from', to: 'to' } as const;
/**
 * Optional name of the preset that produced from/to (`?period=this-week`). Only a label hint: the dates
 * decide what's listed, and the hint is ignored once it no longer matches them (an old bookmark).
 */
const PERIOD_HINT = 'period';

export const readPeriodHint = (params: URLSearchParams) => params.get(PERIOD_HINT);

const CATEGORY_ID = /^[a-z0-9-]{1,36}$/;

/**
 * Reads the filters from the URL, dropping anything malformed instead of sending it to the API.
 * Dates count only as a valid pair (both set, From ≤ To); a half or broken range means "all dates".
 */
export function readExpenseFilters(params: URLSearchParams): ExpenseFilters {
  const categoryId = params.get(PARAM.categoryId);
  const range = { from: params.get(PARAM.from) ?? '', to: params.get(PARAM.to) ?? '' };
  const conditions = readConditionSet(params);
  return {
    categoryId: categoryId && CATEGORY_ID.test(categoryId) ? categoryId : undefined,
    ...(rangeError(range) ? {} : range),
    ...(conditions.conditions.length ? { conditions } : {}),
  };
}

/** `?category=…&from=…&to=…` for a link to the Expenses page ('' when there's no filter). */
export function expenseFiltersSearch(filters: ExpenseFilters, periodHint?: string): string {
  const params = new URLSearchParams();
  for (const key of ['categoryId', 'from', 'to'] as const) {
    const value = filters[key];
    if (value) params.set(PARAM[key], value);
  }
  if (periodHint && filters.from && filters.to) params.set(PERIOD_HINT, periodHint);
  if (filters.conditions) writeConditionSet(params, filters.conditions);
  const search = params.toString();
  return search ? `?${search}` : '';
}
