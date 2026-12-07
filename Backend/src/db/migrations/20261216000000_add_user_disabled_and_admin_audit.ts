import type { Knex } from 'knex';

/**
 * - `users.disabled_at`: a disabled (suspended) user can't sign in, and their existing tokens stop working.
 *   Their data is kept, unlike a delete.
 * - `admin_audit_log`: one row per admin action (role change, disable/enable, delete). The target has no
 *   foreign key so its rows survive the user being deleted; the email is copied for the same reason.
 *
 * This file is frozen once applied: it must not import app code that may change later.
 */
export async function up(knex: Knex): Promise<void> {
  await knex.schema.alterTable('users', (t) => {
    t.datetime('disabled_at', { precision: 3 }).nullable().after('role');
  });

  await knex.schema.createTable('admin_audit_log', (t) => {
    t.charset('utf8mb4');
    t.collate('utf8mb4_unicode_ci');
    t.uuid('id').primary();
    t.uuid('actor_id').nullable().references('id').inTable('users').onDelete('SET NULL');
    t.string('actor_email', 255).notNullable();
    t.string('action', 40).notNullable();
    t.uuid('target_id').nullable();
    t.string('target_email', 255).nullable();
    t.json('details').nullable();
    t.datetime('created_at', { precision: 3 }).notNullable().defaultTo(knex.raw('CURRENT_TIMESTAMP(3)'));
    t.index(['created_at']);
    t.index(['target_id']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTable('admin_audit_log');
  await knex.schema.alterTable('users', (t) => {
    t.dropColumn('disabled_at');
  });
}
