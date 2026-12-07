import type { Knex } from 'knex';

/**
 * Flexi loans: a sanctioned limit to withdraw from and repay into at any time, with interest on what is used.
 * - `loans.kind`: 'emi' (a fixed EMI schedule, as before) or 'flexi'.
 * - `loans.interest_only_months`: flexi hybrid: the first months' dues are interest only (0: a flexi term loan).
 *   The limit then comes down each month on the schedule of a regular loan of the whole limit (the dropline).
 * - `loan_movements`: what changes a flexi loan's outstanding: the amount owed when tracking started
 *   ('opening'), withdrawals into an account, repayments from one, and the principal part of each due paid
 *   ('principal', linked to its due date so "undo" can remove it).
 */
export async function up(knex: Knex): Promise<void> {
  await knex.schema.alterTable('loans', (t) => {
    t.enum('kind', ['emi', 'flexi']).notNullable().defaultTo('emi').after('type');
    t.smallint('interest_only_months').unsigned().notNullable().defaultTo(0).after('tenure_months');
  });

  await knex.schema.createTable('loan_movements', (t) => {
    t.charset('utf8mb4');
    t.collate('utf8mb4_unicode_ci');
    t.uuid('id').primary();
    t.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.uuid('loan_id').notNullable().references('id').inTable('loans').onDelete('CASCADE');
    t.enum('kind', ['opening', 'withdrawal', 'repayment', 'principal']).notNullable();
    t.decimal('amount', 14, 2).notNullable();
    t.date('movement_date').notNullable();
    t.uuid('account_id').nullable().references('id').inTable('accounts').onDelete('SET NULL');
    t.date('due_date').nullable(); // 'principal' only: the due it was part of
    t.string('note', 500).nullable();
    t.datetime('created_at', { precision: 3 }).notNullable().defaultTo(knex.raw('CURRENT_TIMESTAMP(3)'));
    t.datetime('updated_at', { precision: 3 })
      .notNullable()
      .defaultTo(knex.raw('CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)'));
    t.index(['loan_id', 'movement_date']);
    t.index(['account_id', 'movement_date']);
    t.unique(['loan_id', 'due_date']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTable('loan_movements');
  await knex.schema.alterTable('loans', (t) => {
    t.dropColumn('interest_only_months');
    t.dropColumn('kind');
  });
}
