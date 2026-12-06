import type { Knex } from 'knex';

/** Exact shape of a row in the `users` table (snake_case, as stored). */
export interface UserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string; // scrypt$N$r$p$salt$hash
  created_at: Date;
  updated_at: Date;
}

// Registers the table with Knex so db('users') is fully typed.
declare module 'knex/types/tables.js' {
  interface Tables {
    users: Knex.CompositeTableType<
      UserRow,
      Omit<UserRow, 'created_at' | 'updated_at'>,
      Partial<Omit<UserRow, 'id' | 'created_at' | 'updated_at'>>
    >;
  }
}
