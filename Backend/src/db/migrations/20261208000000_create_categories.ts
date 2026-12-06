import type { Knex } from 'knex';

/**
 * Categories become data instead of a fixed list in code:
 * - Built-in categories have user_id NULL, everyone sees them, and they keep the old ids ('food', …),
 *   so existing expenses need no data change.
 * - Users add their own (user_id set, UUID ids).
 * expenses.category is renamed to category_id and becomes a foreign key.
 *
 * This file is frozen once applied: it must not import app code that may change later.
 */
const DEFAULTS = [
  { id: 'food', name: 'Food', icon: 'restaurant', color: '#ef6c00', sort_order: 1 },
  { id: 'transport', name: 'Transport', icon: 'car', color: '#1e88e5', sort_order: 2 },
  { id: 'housing', name: 'Housing', icon: 'home', color: '#6d4c41', sort_order: 3 },
  { id: 'utilities', name: 'Utilities', icon: 'bolt', color: '#f9a825', sort_order: 4 },
  { id: 'shopping', name: 'Shopping', icon: 'shopping_bag', color: '#d81b60', sort_order: 5 },
  { id: 'health', name: 'Health', icon: 'hospital', color: '#e53935', sort_order: 6 },
  { id: 'entertainment', name: 'Entertainment', icon: 'movie', color: '#8e24aa', sort_order: 7 },
  { id: 'other', name: 'Other', icon: 'category', color: '#757575', sort_order: 99 },
];
const DEFAULT_IDS = DEFAULTS.map((c) => c.id);

// Untyped table access: the typed table definitions describe the app's current schema, not this step's.
const table = (knex: Knex, name: string) => knex(name);

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('categories', (t) => {
    t.charset('utf8mb4');
    t.collate('utf8mb4_unicode_ci'); // case-insensitive, so "Pets" and "pets" count as the same name
    t.string('id', 36).primary();
    t.uuid('user_id').nullable().references('id').inTable('users').onDelete('CASCADE');
    t.string('name', 50).notNullable();
    t.string('icon', 30).notNullable();
    t.string('color', 7).notNullable();
    t.integer('sort_order').notNullable().defaultTo(0);
    t.datetime('created_at', { precision: 3 }).notNullable().defaultTo(knex.raw('CURRENT_TIMESTAMP(3)'));
    t.datetime('updated_at', { precision: 3 })
      .notNullable()
      .defaultTo(knex.raw('CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)'));
    t.unique(['user_id', 'name']);
  });

  await table(knex, 'categories').insert(DEFAULTS.map((c) => ({ ...c, user_id: null })));
  await table(knex, 'expenses').whereNotIn('category', DEFAULT_IDS).update({ category: 'other' });

  await knex.raw('ALTER TABLE expenses CHANGE category category_id VARCHAR(36) NOT NULL');
  await knex.schema.alterTable('expenses', (t) => {
    // CASCADE (not RESTRICT) so deleting a user, which removes both their expenses and their categories,
    // never fails on ordering. The app moves expenses to 'other' before it deletes a category.
    t.foreign('category_id').references('id').inTable('categories').onDelete('CASCADE');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable('expenses', (t) => {
    t.dropForeign(['category_id']);
  });
  await table(knex, 'expenses').whereNotIn('category_id', DEFAULT_IDS).update({ category_id: 'other' });
  await knex.raw('ALTER TABLE expenses CHANGE category_id category VARCHAR(30) NOT NULL');
  await knex.schema.dropTable('categories');
}
