import type { Knex } from 'knex';

/** Exact shape of a row in the `categories` table. */
export interface CategoryRow {
  id: string; // built-ins use readable ids ('food'); custom ones are UUIDs
  user_id: string | null; // null = built-in, shared by every user
  name: string;
  icon: string;
  color: string; // '#rrggbb'
  sort_order: number;
  created_at: Date;
  updated_at: Date;
}

declare module 'knex/types/tables.js' {
  interface Tables {
    categories: Knex.CompositeTableType<
      CategoryRow,
      Omit<CategoryRow, 'sort_order' | 'created_at' | 'updated_at'> & Partial<Pick<CategoryRow, 'sort_order'>>,
      Partial<Pick<CategoryRow, 'name' | 'icon' | 'color'>>
    >;
  }
}
