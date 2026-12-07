/** ISO-8601 date string, e.g. "2026-12-06". */
export type ISODateString = string;

export type ID = string;

/** Calendar dates, both included. */
export interface DateRange {
  from: ISODateString;
  to: ISODateString;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}
