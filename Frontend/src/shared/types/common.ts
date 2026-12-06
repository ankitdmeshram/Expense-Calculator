/** ISO-8601 date string, e.g. "2026-12-06". */
export type ISODateString = string;

export type ID = string;

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}
