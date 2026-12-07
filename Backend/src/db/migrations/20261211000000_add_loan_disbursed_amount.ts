import type { Knex } from 'knex';

/**
 * How much of the sanctioned amount (`principal`) has been paid out so far, e.g. a home loan disbursed in
 * stages while the house is built. Optional (null: all of it). EMIs and interest are worked out on it.
 *
 * This file is frozen once applied: it must not import app code that may change later.
 */
export async function up(knex: Knex): Promise<void> {
  await knex.schema.alterTable('loans', (t) => {
    t.decimal('disbursed_amount', 14, 2).nullable().after('principal');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable('loans', (t) => {
    t.dropColumn('disbursed_amount');
  });
}
