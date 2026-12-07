import { randomUUID } from 'node:crypto';
import type { Db } from '../../db/knex.js';
import { isDuplicateKeyError } from '../../db/errors.js';
import { AppError } from '../../shared/errors/AppError.js';
import type { Paginated } from '../../shared/types/pagination.js';
import type { UserRow } from './user.table.js';
import type { CreateUserData, ListUsersParams, UserEntity, UserRole } from './user.types.js';

/** Data-access contract. Services depend on this, not on Knex. */
export interface UserRepository {
  findById(id: string): Promise<UserEntity | null>;
  findByEmail(email: string): Promise<UserEntity | null>;
  create(data: CreateUserData): Promise<UserEntity>;
  list(params: ListUsersParams): Promise<Paginated<UserEntity>>;
  updateRole(id: string, role: UserRole): Promise<UserEntity | null>;
  /** `null` re-enables the account. */
  setDisabledAt(id: string, disabledAt: Date | null): Promise<UserEntity | null>;
  /** Returns false if no such user. */
  delete(id: string): Promise<boolean>;
  /**
   * Runs `fn` in a transaction that holds a lock on every admin row, passing a repository bound to that
   * transaction and the number of active (not disabled) admins. Concurrent callers wait their turn, so a
   * check like "is this the last admin?" can't be raced by two requests at once.
   */
  withAdminLock<T>(fn: (users: UserRepository, activeAdmins: number) => Promise<T>): Promise<T>;
}

const toEntity = (row: UserRow): UserEntity => ({
  id: row.id,
  name: row.name,
  email: row.email,
  passwordHash: row.password_hash,
  role: row.role,
  disabledAt: row.disabled_at,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

/** Escapes LIKE wildcards so a search for "50%" matches literally. */
const likeContains = (text: string) => `%${text.replace(/[\\%_]/g, '\\$&')}%`;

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
    // MySQL has no RETURNING, so read the row back (gets DB-generated defaults).
    const user = await this.findById(id);
    if (!user) throw new Error(`User ${id} not found after insert`);
    return user;
  }

  async list({ page, pageSize, search, role, status }: ListUsersParams) {
    const query = this.db('users')
      .modify((q) => {
        if (role) q.where({ role });
        if (status === 'active') q.whereNull('disabled_at');
        if (status === 'disabled') q.whereNotNull('disabled_at');
      })
      .modify((q) => {
        if (search) {
          // Plain LIKE (not whereLike, which forces a case-sensitive utf8_bin collation MySQL rejects here).
          const pattern = likeContains(search);
          q.where((w) => w.where('name', 'like', pattern).orWhere('email', 'like', pattern));
        }
      });

    const [rows, countRow] = await Promise.all([
      query
        .clone()
        .orderBy('created_at', 'desc')
        .limit(pageSize)
        .offset((page - 1) * pageSize),
      query.clone().count<{ total: number | string }>({ total: '*' }).first(),
    ]);

    return { items: rows.map(toEntity), total: Number(countRow?.total ?? 0), page, pageSize };
  }

  async updateRole(id: string, role: UserRole) {
    const changed = await this.db('users').where({ id }).update({ role });
    return changed ? this.findById(id) : null;
  }

  async setDisabledAt(id: string, disabledAt: Date | null) {
    const changed = await this.db('users').where({ id }).update({ disabled_at: disabledAt });
    return changed ? this.findById(id) : null;
  }

  async delete(id: string) {
    return (await this.db('users').where({ id }).del()) > 0;
  }

  async withAdminLock<T>(fn: (users: UserRepository, activeAdmins: number) => Promise<T>): Promise<T> {
    return this.db.transaction(async (trx) => {
      // FOR UPDATE reads the latest committed rows and blocks other lockers until this transaction ends.
      const admins = await trx('users').where({ role: 'admin' }).select('id', 'disabled_at').forUpdate();
      const active = admins.filter((a) => a.disabled_at === null).length;
      return fn(new KnexUserRepository(trx), active);
    });
  }
}
