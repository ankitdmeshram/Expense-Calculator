import type { Knex } from 'knex';

/**
 * Loans: a fixed-rate loan repaid in equal monthly instalments (EMIs): home, car, personal, a card EMI, …
 * - The schedule follows from principal, rate, tenure, EMI and the first EMI date; `emi_day` keeps the
 *   anchor so a 31st EMI falls on 28/29 Feb and on the 31st again in March.
 * - `next_due_date` points at the next unpaid EMI. EMIs before it were paid, through the app or (before
 *   `start_date`, where tracking began) outside it.
 * - An expense paid for an EMI remembers which loan (`loan_id`) and which EMI (`due_date`); the unique
 *   index makes paying the same EMI twice impossible.
 * Also adds the built-in "Loan EMI" category.
 *
 * This file is frozen once applied: it must not import app code that may change later.
 */
const CATEGORY = {
  id: 'loan-emi',
  name: 'Loan EMI',
  icon: 'loan',
  color: '#3949ab',
  sort_order: 9,
  user_id: null,
};

// Untyped table access: the typed table definitions describe the app's current schema, not this step's.
const table = (knex: Knex, name: string) => knex(name);

export async function up(knex: Knex): Promise<void> {
  await table(knex, 'categories').insert(CATEGORY);

  await knex.schema.createTable('loans', (t) => {
    t.charset('utf8mb4');
    t.collate('utf8mb4_unicode_ci');
    t.uuid('id').primary();
    t.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.string('name', 100).notNullable();
    t.enum('type', ['home', 'car', 'personal', 'education', 'gold', 'card_emi', 'other']).notNullable();
    t.decimal('principal', 14, 2).notNullable();
    t.decimal('annual_rate', 6, 3).notNullable(); // % per year, fixed
    t.smallint('tenure_months').unsigned().notNullable();
    t.decimal('emi', 12, 2).notNullable();
    // CASCADE like expenses: the app moves loans to "Other" before it deletes a category.
    t.string('category_id', 36).notNullable().references('id').inTable('categories').onDelete('CASCADE');
    t.date('first_emi_date').notNullable();
    t.tinyint('emi_day').unsigned().notNullable(); // 1–31
    t.date('start_date').notNullable(); // first EMI tracked here; "undo" never goes before it
    t.date('next_due_date').notNullable(); // past the last EMI once the loan is repaid
    t.string('note', 500).nullable();
    t.datetime('created_at', { precision: 3 }).notNullable().defaultTo(knex.raw('CURRENT_TIMESTAMP(3)'));
    t.datetime('updated_at', { precision: 3 })
      .notNullable()
      .defaultTo(knex.raw('CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)'));
    t.index(['user_id', 'next_due_date']);
  });

  await knex.schema.alterTable('expenses', (t) => {
    // SET NULL: deleting a loan keeps the money that was really paid.
    t.uuid('loan_id').nullable().references('id').inTable('loans').onDelete('SET NULL');
    t.unique(['loan_id', 'due_date']);
  });
}

export async function down(knex: Knex): Promise<void> {
  // `due_date` stays (subscriptions use it); EMI payments lose it along with the link.
  await table(knex, 'expenses').whereNotNull('loan_id').update({ due_date: null });
  await knex.schema.alterTable('expenses', (t) => {
    t.dropForeign(['loan_id']);
    t.dropUnique(['loan_id', 'due_date']);
    t.dropColumn('loan_id');
  });
  await knex.schema.dropTable('loans');
  await table(knex, 'expenses').where({ category_id: CATEGORY.id }).update({ category_id: 'other' });
  await table(knex, 'categories').where({ id: CATEGORY.id }).delete();
}
