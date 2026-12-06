import { randomUUID } from 'node:crypto';
import type { Db } from '../../db/knex.js';
import { isDuplicateKeyError } from '../../db/errors.js';
import { AppError } from '../../shared/errors/AppError.js';
import type { UserRow } from './user.table.js';
import type { CreateUserData, UserEntity } from './user.types.js';

/** Data-access contract. Services depend on this, not on Knex. */
export interface UserRepository {
  findById(id: string): Promise<UserEntity | null>;
  findByEmail(email: string): Promise<UserEntity | null>;
  create(data: CreateUserData): Promise<UserEntity>;
}

const toEntity = (row: UserRow): UserEntity => ({
  id: row.id,
  name: row.name,
  email: row.email,
  passwordHash: row.password_hash,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export class KnexUserRepository implements UserRepository {
  constructor(private readonly db: Db) {}

  async findById(id: string) {
    const row = await this.db('users').where({ id }).first();
    return row ? toEntity(row) : null;
  }

  async findByEmail(email: string) {
    const row = await this.db('users').where({ email }).first();
    return row ? toEntity(row) : null;
  }

  async create({ name, email, passwordHash }: CreateUserData) {
    const id = randomUUID();
    try {
      await this.db('users').insert({ id, name, email, password_hash: passwordHash });
    } catch (error) {
      // Unique index on email — covers two simultaneous sign-ups with the same email.
      if (isDuplicateKeyError(error)) throw AppError.conflict('An account with this email already exists');
      throw error;
    }
    // MySQL has no RETURNING, so read the row back (gets DB-generated timestamps).
    const user = await this.findById(id);
    if (!user) throw new Error(`User ${id} not found after insert`);
    return user;
  }
}
