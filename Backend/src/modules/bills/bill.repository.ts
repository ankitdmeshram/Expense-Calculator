import { randomUUID } from "node:crypto";
import type { Knex } from "knex";
import type { Db } from "../../db/knex.js";
import type { AccountType } from "../accounts/account.table.js";
import type { BillRow } from "./bill.table.js";
import type { BillData, BillEntity, BillStatus } from "./bill.types.js";

/** What gets stored besides the editable fields. */
export interface BillSchedule {
  billingDay: number;
  startDate: string;
}

/** The expense written when a bill is paid. */
export interface BillPaymentRecord {
  title: string;
  amount: number;
  categoryId: string;
  date: string;
  accountId: string | null;
  note: string | null;
}

/** Every method is scoped to one user. Null/false: not found or someone else's. */
export interface BillRepository {
  list(userId: string): Promise<BillEntity[]>;
  findById(userId: string, id: string): Promise<BillEntity | null>;
  create(
    userId: string,
    data: BillData,
    schedule: BillSchedule,
  ): Promise<BillEntity>;
  update(
    userId: string,
    id: string,
    data: BillData,
    schedule: BillSchedule,
  ): Promise<BillEntity | null>;
  setStatus(
    userId: string,
    id: string,
    status: BillStatus,
  ): Promise<BillEntity | null>;
  delete(userId: string, id: string): Promise<boolean>;
  /**
   * Moves the next bill from `due` to `next`, but only if it is still `due` (so the same bill is never
   * handled twice). With `payment`, also records the expense that paid `due`, in the same transaction.
   * Returns null if the bill was already handled, otherwise the new expense's id (null when skipping).
   */
  advance(
    userId: string,
    id: string,
    due: string,
    next: string,
    payment?: BillPaymentRecord,
  ): Promise<{ expenseId: string | null } | null>;
  /**
   * Moves the next bill back from `current` to `previous` (if it is still `current`) and deletes the
   * expense that paid `previous`, if any. Returns null if it moved meanwhile, else whether an expense went.
   */
  rewind(
    userId: string,
    id: string,
    current: string,
    previous: string,
  ): Promise<{ removedExpense: boolean } | null>;
}

type Row = BillRow & {
  category_name: string;
  category_icon: string;
  category_color: string;
  paid_count: number | string | null;
  total_paid: number | string | null;
  last_paid_amount: string | null;
  last_paid_on: Date | null;
  account_name: string | null;
  account_type: AccountType | null;
};

const isoDate = (d: Date) => d.toISOString().slice(0, 10);

const toEntity = (r: Row): BillEntity => ({
  id: r.id,
  userId: r.user_id,
  name: r.name,
  expectedAmount: r.expected_amount === null ? null : Number(r.expected_amount),
  category: {
    id: r.category_id,
    name: r.category_name,
    icon: r.category_icon,
    color: r.category_color,
  },
  intervalMonths: r.interval_months,
  billingDay: r.billing_day,
  startDate: isoDate(r.start_date),
  nextDueDate: isoDate(r.next_due_date),
  status: r.status,
  note: r.note,
  account: r.account_id
    ? { id: r.account_id, name: r.account_name!, type: r.account_type! }
    : null,
  paidCount: Number(r.paid_count ?? 0),
  totalPaid: Number(r.total_paid ?? 0),
  lastPaidAmount:
    r.last_paid_amount === null ? null : Number(r.last_paid_amount),
  lastPaidOn: r.last_paid_on ? isoDate(r.last_paid_on) : null,
  createdAt: r.created_at,
});

const toColumns = (d: BillData, s: BillSchedule) => ({
  name: d.name,
  expected_amount: d.expectedAmount,
  category_id: d.categoryId,
  interval_months: d.intervalMonths,
  billing_day: s.billingDay,
  start_date: s.startDate,
  next_due_date: d.nextDueDate,
  account_id: d.accountId,
  note: d.note,
});

/** The latest payment of bill `b` (by the bill it paid), for one column. */
const LAST_PAYMENT = (column: string) =>
  `(SELECT e.${column} FROM expenses e WHERE e.bill_id = b.id ORDER BY e.due_date DESC LIMIT 1)`;

export class KnexBillRepository implements BillRepository {
  constructor(private readonly db: Db) {}

  /** Bills with their category, account and what has been paid through the app. */
  private withDetails(userId: string) {
    const paid = this.db("expenses")
      .where("user_id", userId)
      .whereNotNull("bill_id")
      .groupBy("bill_id")
      .select(
        "bill_id",
        this.db.raw("COUNT(*) AS paid_count"),
        this.db.raw("SUM(amount) AS total_paid"),
      )
      .as("p");
    return this.db("bills as b")
      .join("categories as c", "c.id", "b.category_id")
      .leftJoin(paid, "p.bill_id", "b.id")
      .leftJoin("accounts as a", "a.id", "b.account_id")
      .where("b.user_id", userId)
      .select<Row[]>(
        "b.*",
        "c.name as category_name",
        "c.icon as category_icon",
        "c.color as category_color",
        "p.paid_count",
        "p.total_paid",
        this.db.raw(`${LAST_PAYMENT("amount")} AS last_paid_amount`),
        this.db.raw(`${LAST_PAYMENT("expense_date")} AS last_paid_on`),
        "a.name as account_name",
        "a.type as account_type",
      );
  }

  async list(userId: string) {
    const rows = await this.withDetails(userId)
      // Active first (soonest bill first), then paused, then stopped.
      .orderByRaw("FIELD(b.status, 'active', 'paused', 'stopped')")
      .orderBy([{ column: "b.next_due_date" }, { column: "b.name" }]);
    return rows.map(toEntity);
  }

  async findById(userId: string, id: string) {
    const [row] = await this.withDetails(userId).where("b.id", id);
    return row ? toEntity(row) : null;
  }

  async create(userId: string, data: BillData, schedule: BillSchedule) {
    const id = randomUUID();
    await this.db("bills").insert({
      id,
      user_id: userId,
      ...toColumns(data, schedule),
    });
    return (await this.findById(userId, id))!;
  }

  async update(
    userId: string,
    id: string,
    data: BillData,
    schedule: BillSchedule,
  ) {
    const changed = await this.db("bills")
      .where({ id, user_id: userId })
      .update(toColumns(data, schedule));
    return changed ? this.findById(userId, id) : null;
  }

  async setStatus(userId: string, id: string, status: BillStatus) {
    const changed = await this.db("bills")
      .where({ id, user_id: userId })
      .update({ status });
    return changed ? this.findById(userId, id) : null;
  }

  async delete(userId: string, id: string) {
    return (await this.db("bills").where({ id, user_id: userId }).delete()) > 0;
  }

  async advance(
    userId: string,
    id: string,
    due: string,
    next: string,
    payment?: BillPaymentRecord,
  ) {
    return this.db.transaction(async (trx: Knex.Transaction) => {
      const moved = await trx("bills")
        .where({ id, user_id: userId })
        .whereRaw("next_due_date = ?", [due]) // DATE vs 'YYYY-MM-DD': an exact calendar-day match
        .update({ next_due_date: next });
      if (!moved) return null;
      if (!payment) return { expenseId: null };
      const expenseId = randomUUID();
      await trx("expenses").insert({
        id: expenseId,
        user_id: userId,
        title: payment.title,
        amount: payment.amount,
        category_id: payment.categoryId,
        expense_date: payment.date,
        note: payment.note,
        account_id: payment.accountId,
        bill_id: id,
        due_date: due,
      });
      return { expenseId };
    });
  }

  async rewind(userId: string, id: string, current: string, previous: string) {
    return this.db.transaction(async (trx: Knex.Transaction) => {
      const moved = await trx("bills")
        .where({ id, user_id: userId })
        .whereRaw("next_due_date = ?", [current])
        .update({ next_due_date: previous });
      if (!moved) return null;
      const removed = await trx("expenses")
        .where({ user_id: userId, bill_id: id })
        .whereRaw("due_date = ?", [previous])
        .delete();
      return { removedExpense: removed > 0 };
    });
  }
}
