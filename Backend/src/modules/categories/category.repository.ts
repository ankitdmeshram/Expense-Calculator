import { randomUUID } from 'node:crypto';
import type { Knex } from 'knex';
import type { Db } from '../../db/knex.js';
import type { CategoryData, CategoryEntity } from './category.types.js';

/**
 * A user's categories are the built-in ones (user_id NULL) plus their own.
 * Every method is scoped to one user: nobody can see or change another user's categories.
 */
export interface CategoryRepository {
  /** Built-ins first (fixed order), then the user's own by name. */
  listForUser(userId: string): Promise<CategoryEntity[]>;
  /** A built-in or one of the user's own; null otherwise. */
  findAccessible(userId: string, id: string): Promise<CategoryEntity | null>;
  /** Same-name category (case-insensitive) the user can see, if any. */
  findByName(userId: string, name: string): Promise<CategoryEntity | null>;
  countCustom(userId: string): Promise<number>;
  create(userId: string, data: CategoryData): Promise<CategoryEntity>;
  /** Only the user's own categories; null when not found. */
  update(userId: string, id: string, data: CategoryData): Promise<CategoryEntity | null>;
  /** Moves the user's expenses to `fallbackId`, then deletes the category. False when not found. */
  deleteAndReassign(userId: string, id: string, fallbackId: string): Promise<boolean>;
}

interface CategoryWithCountRow {
  id: string;
  user_id: string | null;
  name: string;
  icon: string;
  color: string;
  expense_count: number | string;
}

const toEntity = (row: CategoryWithCountRow): CategoryEntity => ({
  id: row.id,
  userId: row.user_id,
  name: row.name,
  icon: row.icon,
  color: row.color,
  expenseCount: Number(row.expense_count),
});

export class KnexCategoryRepository implements CategoryRepository {
  constructor(private readonly db: Db) {}

  /** Categories visible to the user, each with the number of that user's expenses in it. */
  private visible(userId: string) {
    return this.db('categories as c')
      .leftJoin('expenses as e', (join) => {
        join.on('e.category_id', '=', 'c.id').andOn('e.user_id', '=', this.db.raw('?', [userId]));
      })
      .where((q) => q.whereNull('c.user_id').orWhere('c.user_id', userId))
      .groupBy('c.id')
      .select<CategoryWithCountRow[]>(
        'c.id',
        'c.user_id',
        'c.name',
        'c.icon',
        'c.color',
        this.db.raw('COUNT(e.id) AS expense_count'),
      );
  }

  async listForUser(userId: string) {
    const rows = await this.visible(userId)
      .orderByRaw('c.user_id IS NULL DESC') // built-ins first
      .orderBy([{ column: 'c.sort_order' }, { column: 'c.name' }]);
    return rows.map(toEntity);
  }

  async findAccessible(userId: string, id: string) {
    const [row] = await this.visible(userId).where('c.id', id);
    return row ? toEntity(row) : null;
  }

  async findByName(userId: string, name: string) {
    const [row] = await this.visible(userId).where('c.name', name); // column collation is case-insensitive
    return row ? toEntity(row) : null;
  }

  async countCustom(userId: string) {
    const row = await this.db('categories').where({ user_id: userId }).count<{ total: number | string }>({ total: '*' }).first();
    return Number(row?.total ?? 0);
  }

  async create(userId: string, { name, icon, color }: CategoryData) {
    const id = randomUUID();
    await this.db('categories').insert({ id, user_id: userId, name, icon, color });
    const category = await this.findAccessible(userId, id);
    if (!category) throw new Error(`Category ${id} not found after insert`);
    return category;
  }

  async update(userId: string, id: string, { name, icon, color }: CategoryData) {
    const own = await this.db('categories').where({ id, user_id: userId }).first('id');
    if (!own) return null;
    await this.db('categories').where({ id, user_id: userId }).update({ name, icon, color });
    return this.findAccessible(userId, id);
  }

  async deleteAndReassign(userId: string, id: string, fallbackId: string) {
    return this.db.transaction(async (trx: Knex.Transaction) => {
      await trx('expenses').where({ user_id: userId, category_id: id }).update({ category_id: fallbackId });
      await trx('subscriptions').where({ user_id: userId, category_id: id }).update({ category_id: fallbackId });
      await trx('loans').where({ user_id: userId, category_id: id }).update({ category_id: fallbackId });
      await trx('bills').where({ user_id: userId, category_id: id }).update({ category_id: fallbackId });
      const deleted = await trx('categories').where({ id, user_id: userId }).delete();
      return deleted > 0;
    });
  }
}
