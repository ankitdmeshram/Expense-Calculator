import type { Knex } from 'knex';

// scrypt hashes (~130 chars, with parameters) don't fit the original VARCHAR(100).
export async function up(knex: Knex): Promise<void> {
  await knex.schema.alterTable('users', (t) => {
    t.string('password_hash', 255).notNullable().alter();
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable('users', (t) => {
    t.string('password_hash', 100).notNullable().alter();
  });
}
