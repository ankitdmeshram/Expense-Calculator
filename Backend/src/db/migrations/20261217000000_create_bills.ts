import type { Knex } from "knex";

/**
 * Bills: something due every N months whose amount changes each time (electricity, water, phone, gas, a credit
 * card statement). Unlike a subscription, the amount is entered when it is paid; `expected_amount` is only a
 * rough figure for planning and may be empty.
 * - `next_due_date` points at the next unpaid bill; "Mark paid" records an expense for it and moves it on.
 * - `billing_day` keeps the anchor, so a bill due on the 31st falls on 28/29 Feb and on the 31st again in March.
 * - An expense paid for a bill remembers which (`bill_id`) and for which due date (`due_date`, shared with
 *   subscriptions and loans); the unique index makes paying the same bill twice impossible.
 *
 * This file is frozen once applied: it must not import app code that may change later.
 */
// Untyped table access: the typed table definitions describe the app's current schema, not this step's.
const table = (knex: Knex, name: string) => knex(name);

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable("bills", (t) => {
    t.charset("utf8mb4");
    t.collate("utf8mb4_unicode_ci");
    t.uuid("id").primary();
    t.uuid("user_id")
      .notNullable()
      .references("id")
      .inTable("users")
      .onDelete("CASCADE");
    t.string("name", 100).notNullable();
    t.decimal("expected_amount", 12, 2).nullable(); // a typical bill, for planning; null: not known
    // CASCADE like expenses: the app moves bills to "Other" before it deletes a category.
    t.string("category_id", 36)
      .notNullable()
      .references("id")
      .inTable("categories")
      .onDelete("CASCADE");
    t.tinyint("interval_months").unsigned().notNullable(); // 1 monthly, 2 bi-monthly, 3 quarterly, …
    t.tinyint("billing_day").unsigned().notNullable(); // 1–31
    t.date("start_date").notNullable(); // first bill tracked here; "undo" never goes before it
    t.date("next_due_date").notNullable();
    t.enum("status", ["active", "paused", "stopped"])
      .notNullable()
      .defaultTo("active");
    t.uuid("account_id")
      .nullable()
      .references("id")
      .inTable("accounts")
      .onDelete("SET NULL");
    t.string("note", 500).nullable();
    t.datetime("created_at", { precision: 3 })
      .notNullable()
      .defaultTo(knex.raw("CURRENT_TIMESTAMP(3)"));
    t.datetime("updated_at", { precision: 3 })
      .notNullable()
      .defaultTo(
        knex.raw("CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)"),
      );
    t.index(["user_id", "status", "next_due_date"]);
  });

  await knex.schema.alterTable("expenses", (t) => {
    // SET NULL: deleting a bill keeps the money that was really spent.
    t.uuid("bill_id")
      .nullable()
      .references("id")
      .inTable("bills")
      .onDelete("SET NULL");
    t.unique(["bill_id", "due_date"]);
  });
}

export async function down(knex: Knex): Promise<void> {
  // `due_date` stays (subscriptions and loans use it); bill payments lose it along with the link.
  await table(knex, "expenses")
    .whereNotNull("bill_id")
    .update({ due_date: null });
  await knex.schema.alterTable("expenses", (t) => {
    t.dropForeign(["bill_id"]);
    t.dropUnique(["bill_id", "due_date"]);
    t.dropColumn("bill_id");
  });
  await knex.schema.dropTable("bills");
}
