import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('expenses', (t) => {
    t.charset('utf8mb4');
    t.collate('utf8mb4_unicode_ci');
    t.uuid('id').primary();
    t.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.string('title', 100).notNullable();
    t.decimal('amount', 12, 2).notNullable(); // exact money, up to 9,999,999,999.99
    t.string('category', 30).notNullable();
    t.date('expense_date').notNullable();
    t.string('note', 500).nullable();
    t.datetime('created_at', { precision: 3 }).notNullable().defaultTo(knex.raw('CURRENT_TIMESTAMP(3)'));
    t.datetime('updated_at', { precision: 3 })
      .notNullable()
      .defaultTo(knex.raw('CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)'));
    // A user's expenses, newest date first: the main list query.
    t.index(['user_id', 'expense_date']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTable('expenses');
}
