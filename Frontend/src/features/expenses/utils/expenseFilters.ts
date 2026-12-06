import type { ExpenseFilters } from '../types/expense.types';

/**
 * The Expenses page keeps its filters in the URL — `?category=food&from=2026-12-01&to=2026-12-07` —
 * so other screens (the dashboard) can link to a filtered list, and reload/back keep it.
 */
const PARAM = { categoryId: 'category', from: 'from', to: 'to' } as const;

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const CATEGORY_ID = /^[a-z0-9-]{1,36}$/;

const isDate = (v: string | null): v is string => !!v && DATE.test(v) && !Number.isNaN(Date.parse(v));

/** Reads the filters from the URL, dropping anything malformed instead of sending it to the API. */
export function readExpenseFilters(params: URLSearchParams): ExpenseFilters {
  const categoryId = params.get(PARAM.categoryId);
  let from = params.get(PARAM.from);
  let to = params.get(PARAM.to);
  if (!isDate(from)) from = null;
  if (!isDate(to)) to = null;
  if (from && to && from > to) [from, to] = [to, from];
  return {
    categoryId: categoryId && CATEGORY_ID.test(categoryId) ? categoryId : undefined,
    from: from ?? undefined,
    to: to ?? undefined,
  };
}

/** `?category=…&from=…&to=…` for a link to the Expenses page ('' when there's no filter). */
export function expenseFiltersSearch(filters: ExpenseFilters): string {
  const params = new URLSearchParams();
  for (const key of ['categoryId', 'from', 'to'] as const) {
    const value = filters[key];
    if (value) params.set(PARAM[key], value);
  }
  const search = params.toString();
  return search ? `?${search}` : '';
}
