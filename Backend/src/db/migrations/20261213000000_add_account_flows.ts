import type { Knex } from 'knex';

/**
 * Money moving in and out of accounts between the balances the user enters:
 * - `expenses.account_id`: which account paid it (optional). SET NULL: deleting an account keeps the expense.
 * - `transfers`: money moved between two of the user's accounts (a card bill paid from the bank, cash withdrawn,
 *   money put in a deposit). Not spending, so not an expense. CASCADE: they go with either account.
 * An account's live balance is its latest balance entered plus what moved after that day.
 *
 * This file is frozen once applied: it must not import app code that may change later.
 */
export async function up(knex: Knex): Promise<void> {
  await knex.schema.alterTable('expenses', (t) => {
    t.uuid('account_id').nullable().references('id').inTable('accounts').onDelete('SET NULL');
    t.index(['account_id', 'expense_date']);
  });

  await knex.schema.createTable('transfers', (t) => {
    t.charset('utf8mb4');
    t.collate('utf8mb4_unicode_ci');
    t.uuid('id').primary();
    t.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.uuid('from_account_id').notNullable().references('id').inTable('accounts').onDelete('CASCADE');
    t.uuid('to_account_id').notNullable().references('id').inTable('accounts').onDelete('CASCADE');
    t.decimal('amount', 14, 2).notNullable();
    t.date('transfer_date').notNullable();
    t.string('note', 500).nullable();
    t.datetime('created_at', { precision: 3 }).notNullable().defaultTo(knex.raw('CURRENT_TIMESTAMP(3)'));
    t.datetime('updated_at', { precision: 3 })
      .notNullable()
      .defaultTo(knex.raw('CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)'));
    t.index(['user_id', 'transfer_date']);
    t.index(['from_account_id', 'transfer_date']);
    t.index(['to_account_id', 'transfer_date']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTable('transfers');
  await knex.schema.alterTable('expenses', (t) => {
    t.dropForeign(['account_id']);
    t.dropIndex(['account_id', 'expense_date']);
    t.dropColumn('account_id');
  });
}
