import type { Knex } from 'knex';
import type { UserRole } from './user.types.js';

/** Exact shape of a row in the `users` table (snake_case, as stored). */
export interface UserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string; // scrypt$N$r$p$salt$hash
  role: UserRole;
  created_at: Date;
  updated_at: Date;
}

// Registers the table with Knex so db('users') is fully typed.
declare module 'knex/types/tables.js' {
  interface Tables {
    users: Knex.CompositeTableType<
      UserRow,
      Omit<UserRow, 'role' | 'created_at' | 'updated_at'> & Partial<Pick<UserRow, 'role'>>,
      Partial<Omit<UserRow, 'id' | 'created_at' | 'updated_at'>>
    >;
  }
}
