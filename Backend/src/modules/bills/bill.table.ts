import type { Knex } from "knex";

export type BillStatus = "active" | "paused" | "stopped";

/** Exact shape of a row in the `bills` table. */
export interface BillRow {
  id: string;
  user_id: string;
  name: string;
  expected_amount: string | null; // DECIMAL comes back from mysql2 as a string, to keep it exact
  category_id: string;
  interval_months: number;
  billing_day: number;
  start_date: Date; // DATE, read as UTC midnight
  next_due_date: Date;
  status: BillStatus;
  account_id: string | null; // where "Mark paid" takes the money from by default
  note: string | null;
  created_at: Date;
  updated_at: Date;
}

type Writable = "expected_amount" | "start_date" | "next_due_date";
type Written = {
  expected_amount: number | null;
  start_date: string;
  next_due_date: string;
};

declare module "knex/types/tables.js" {
  interface Tables {
    bills: Knex.CompositeTableType<
      BillRow,
      Omit<
        BillRow,
        Writable | "status" | "account_id" | "created_at" | "updated_at"
      > &
        Written & { status?: BillStatus; account_id?: string | null },
      Partial<
        Omit<
          BillRow,
          Writable | "id" | "user_id" | "created_at" | "updated_at"
        > &
          Written
      >
    >;
  }
}
