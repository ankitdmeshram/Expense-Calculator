import type { Knex } from 'knex';

/**
 * Subscriptions: something billed every N months until cancelled (Netflix, gym, insurance).
 * - `next_due_date` points at the next unpaid bill; "Mark paid" records an expense for it and moves it on.
 * - `billing_day` keeps the anchor, so a 31st subscription bills on 28/29 Feb and on the 31st again in March.
 * - An expense paid for a subscription remembers which (`subscription_id`) and for which bill (`due_date`);
 *   the unique index makes paying the same bill twice impossible.
 * Also adds the built-in "Subscriptions" category.
 *
 * This file is frozen once applied: it must not import app code that may change later.
 */
const CATEGORY = {
  id: 'subscriptions',
  name: 'Subscriptions',
  icon: 'subscription',
  color: '#00897b',
  sort_order: 8,
  user_id: null,
};

// Untyped table access: the typed table definitions describe the app's current schema, not this step's.
const table = (knex: Knex, name: string) => knex(name);

export async function up(knex: Knex): Promise<void> {
  await table(knex, 'categories').insert(CATEGORY);

  await knex.schema.createTable('subscriptions', (t) => {
    t.charset('utf8mb4');
    t.collate('utf8mb4_unicode_ci');
    t.uuid('id').primary();
    t.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.string('name', 100).notNullable();
    t.decimal('amount', 12, 2).notNullable();
    // CASCADE like expenses: the app moves subscriptions to "Other" before it deletes a category.
    t.string('category_id', 36).notNullable().references('id').inTable('categories').onDelete('CASCADE');
    t.tinyint('interval_months').unsigned().notNullable(); // 1 monthly, 3 quarterly, 12 yearly, …
    t.tinyint('billing_day').unsigned().notNullable(); // 1–31
    t.date('start_date').notNullable(); // first bill tracked here; "undo" never goes before it
    t.date('next_due_date').notNullable();
    t.enum('status', ['active', 'paused', 'cancelled']).notNullable().defaultTo('active');
    t.string('note', 500).nullable();
    t.datetime('created_at', { precision: 3 }).notNullable().defaultTo(knex.raw('CURRENT_TIMESTAMP(3)'));
    t.datetime('updated_at', { precision: 3 })
      .notNullable()
      .defaultTo(knex.raw('CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)'));
    t.index(['user_id', 'status', 'next_due_date']);
  });

  await knex.schema.alterTable('expenses', (t) => {
    // SET NULL: deleting a subscription keeps the money that was really spent.
    t.uuid('subscription_id').nullable().references('id').inTable('subscriptions').onDelete('SET NULL');
    t.date('due_date').nullable(); // which bill this expense paid
    t.unique(['subscription_id', 'due_date']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable('expenses', (t) => {
    t.dropForeign(['subscription_id']);
    t.dropUnique(['subscription_id', 'due_date']);
    t.dropColumn('subscription_id');
    t.dropColumn('due_date');
  });
  await knex.schema.dropTable('subscriptions');
  await table(knex, 'expenses').where({ category_id: CATEGORY.id }).update({ category_id: 'other' });
  await table(knex, 'categories').where({ id: CATEGORY.id }).delete();
}
