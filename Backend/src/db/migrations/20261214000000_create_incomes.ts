import type { Knex } from 'knex';

/**
 * Money coming in, and which account bills and EMIs are paid from:
 * - `incomes`: salary, interest, a refund… into an account (optional). SET NULL: deleting the account keeps the
 *   income (it still counts in cash flow), it just stops moving a balance.
 * - `subscriptions.account_id`, `loans.account_id`: where "Mark paid" takes the money from by default. SET NULL.
 *
 * This file is frozen once applied: it must not import app code that may change later.
 */
export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('incomes', (t) => {
    t.charset('utf8mb4');
    t.collate('utf8mb4_unicode_ci');
    t.uuid('id').primary();
    t.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.string('title', 100).notNullable();
    t.decimal('amount', 14, 2).notNullable();
    t.enum('source', [
      'salary',
      'business',
      'freelance',
      'interest',
      'dividend',
      'rent',
      'refund',
      'gift',
      'other',
    ]).notNullable();
    t.date('income_date').notNullable();
    t.uuid('account_id').nullable().references('id').inTable('accounts').onDelete('SET NULL');
    t.string('note', 500).nullable();
    t.datetime('created_at', { precision: 3 }).notNullable().defaultTo(knex.raw('CURRENT_TIMESTAMP(3)'));
    t.datetime('updated_at', { precision: 3 })
      .notNullable()
      .defaultTo(knex.raw('CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)'));
    t.index(['user_id', 'income_date']);
    t.index(['account_id', 'income_date']);
  });

  for (const table of ['subscriptions', 'loans']) {
    await knex.schema.alterTable(table, (t) => {
      t.uuid('account_id').nullable().references('id').inTable('accounts').onDelete('SET NULL');
    });
  }
}

export async function down(knex: Knex): Promise<void> {
  for (const table of ['subscriptions', 'loans']) {
    await knex.schema.alterTable(table, (t) => {
      t.dropForeign(['account_id']);
      t.dropColumn('account_id');
    });
  }
  await knex.schema.dropTable('incomes');
}
