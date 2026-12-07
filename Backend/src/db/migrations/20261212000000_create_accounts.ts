import type { Knex } from 'knex';

/**
 * Accounts: everything the user owns (bank, cash, deposits, investments, …) or owes (credit cards, money
 * borrowed), each with its balance on the dates the user entered one (snapshots, not a ledger):
 * - `account_balances` holds one balance per account per day; the latest is the current balance.
 * - Liabilities store what is owed as a positive number; the account's type says which side it is on.
 * - An archived account (closed) keeps its history but no longer counts from the day it was archived.
 *
 * This file is frozen once applied: it must not import app code that may change later.
 */
const TYPES = [
  'bank',
  'cash',
  'wallet',
  'deposit',
  'retirement',
  'investment',
  'gold',
  'property',
  'lent',
  'other_asset',
  'credit_card',
  'borrowed',
  'other_liability',
];

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('accounts', (t) => {
    t.charset('utf8mb4');
    t.collate('utf8mb4_unicode_ci');
    t.uuid('id').primary();
    t.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.string('name', 100).notNullable();
    t.enum('type', TYPES).notNullable();
    t.string('institution', 100).nullable();
    t.boolean('include_in_net_worth').notNullable().defaultTo(true);
    t.string('note', 500).nullable();
    t.datetime('archived_at', { precision: 3 }).nullable();
    t.datetime('created_at', { precision: 3 }).notNullable().defaultTo(knex.raw('CURRENT_TIMESTAMP(3)'));
    t.datetime('updated_at', { precision: 3 })
      .notNullable()
      .defaultTo(knex.raw('CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)'));
    t.unique(['user_id', 'name']);
  });

  await knex.schema.createTable('account_balances', (t) => {
    t.charset('utf8mb4');
    t.collate('utf8mb4_unicode_ci');
    t.uuid('id').primary();
    t.uuid('account_id').notNullable().references('id').inTable('accounts').onDelete('CASCADE');
    t.date('as_of').notNullable();
    t.decimal('balance', 14, 2).notNullable(); // signed: an overdrawn account, a card in credit
    t.string('note', 200).nullable();
    t.datetime('created_at', { precision: 3 }).notNullable().defaultTo(knex.raw('CURRENT_TIMESTAMP(3)'));
    t.datetime('updated_at', { precision: 3 })
      .notNullable()
      .defaultTo(knex.raw('CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)'));
    t.unique(['account_id', 'as_of']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTable('account_balances');
  await knex.schema.dropTable('accounts');
}
