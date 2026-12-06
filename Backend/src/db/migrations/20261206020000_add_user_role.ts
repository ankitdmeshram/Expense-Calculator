import type { Knex } from 'knex';

// Adds role-based access. Existing users become regular users.
export async function up(knex: Knex): Promise<void> {
  await knex.schema.alterTable('users', (t) => {
    t.string('role', 20).notNullable().defaultTo('user').after('password_hash');
    t.index(['role']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable('users', (t) => {
    t.dropIndex(['role']);
    t.dropColumn('role');
  });
}
