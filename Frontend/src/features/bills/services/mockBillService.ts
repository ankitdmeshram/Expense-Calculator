import {
  mockCategoryStore,
  MOCK_FALLBACK_CATEGORY_ID,
} from "@/features/categories";
import { expenseService } from "@/features/expenses";
import { HttpError } from "@/services/http/httpClient";
import { tokenStorage } from "@/services/storage/tokenStorage";
import { shiftBillingDate } from "@/shared/utils/dueDates";
import type { Bill, BillInput } from "../types/bill.types";
import type { BillService } from "./billService.types";

/**
 * In-browser stand-in for the backend (VITE_USE_MOCK_API=true). Development/demo only.
 * Payments go through the (mock) expense service, so they show up as expenses like the real thing.
 */
const delay = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));

type Payment = { expenseId: string; amount: number; paidOn: string };
type Stored = Omit<
  Bill,
  | "category"
  | "account"
  | "paidCount"
  | "totalPaid"
  | "lastPaidAmount"
  | "lastPaidOn"
  | "averagePaid"
  | "estimatedAmount"
  | "monthlyEstimate"
> & {
  categoryId: string;
  accountId?: string | null;
  /** due date → the expense that paid it */
  payments: Record<string, Payment>;
};

function key(): string {
  const token = tokenStorage.get();
  if (!token) throw new HttpError(401, "Authentication required");
  return `ea.mock.bills.${token}`;
}
const read = (): Stored[] =>
  JSON.parse(localStorage.getItem(key()) ?? "[]") as Stored[];
const write = (items: Stored[]) =>
  localStorage.setItem(key(), JSON.stringify(items));

const STATUS_ORDER = { active: 0, paused: 1, stopped: 2 };
const round2 = (n: number) => Math.round(n * 100) / 100;

function toBill(b: Stored): Bill {
  const { categoryId, accountId, payments, ...rest } = b;
  const category =
    mockCategoryStore.find(categoryId) ??
    mockCategoryStore.find(MOCK_FALLBACK_CATEGORY_ID)!;
  const dues = Object.keys(payments).sort();
  const last = dues.length ? payments[dues.at(-1)!]! : null;
  const totalPaid = round2(
    dues.reduce((sum, d) => sum + payments[d]!.amount, 0),
  );
  const estimatedAmount = b.expectedAmount ?? last?.amount ?? null;
  return {
    ...rest,
    category,
    // The mock doesn't know accounts' names: keep the id, name it generically.
    account: accountId
      ? { id: accountId, name: "Account", type: "bank" }
      : null,
    paidCount: dues.length,
    totalPaid,
    lastPaidAmount: last?.amount ?? null,
    lastPaidOn: last?.paidOn ?? null,
    averagePaid: dues.length ? round2(totalPaid / dues.length) : null,
    estimatedAmount,
    monthlyEstimate:
      estimatedAmount === null
        ? null
        : round2(estimatedAmount / b.intervalMonths),
  };
}

function find(id: string): Stored {
  const b = read().find((x) => x.id === id);
  if (!b) throw new HttpError(404, "Bill not found");
  return b;
}

function save(b: Stored): Bill {
  write(read().map((x) => (x.id === b.id ? b : x)));
  return toBill(b);
}

function active(id: string): Stored {
  const b = find(id);
  if (b.status !== "active")
    throw new HttpError(409, `This bill is ${b.status}. Resume it first.`);
  return b;
}

function check(input: BillInput) {
  if (!mockCategoryStore.find(input.categoryId)) {
    throw new HttpError(422, "Validation failed", {
      details: { categoryId: ["Pick a category"] },
    });
  }
}

const day = (date: string) => Number(date.slice(8, 10));

export const mockBillService: BillService = {
  async list() {
    await delay();
    return read()
      .map(toBill)
      .sort(
        (a, b) =>
          STATUS_ORDER[a.status] - STATUS_ORDER[b.status] ||
          a.nextDueDate.localeCompare(b.nextDueDate) ||
          a.name.localeCompare(b.name),
      );
  },

  async create(input) {
    await delay();
    check(input);
    const b: Stored = {
      ...input,
      id: crypto.randomUUID(),
      billingDay: day(input.nextDueDate),
      startDate: input.nextDueDate,
      status: "active",
      payments: {},
      createdAt: new Date().toISOString(),
    };
    write([...read(), b]);
    return toBill(b);
  },

  async update(id, input) {
    await delay();
    check(input);
    const b = find(id);
    const rescheduled =
      input.nextDueDate !== b.nextDueDate ||
      input.intervalMonths !== b.intervalMonths;
    return save({
      ...b,
      ...input,
      ...(rescheduled && {
        billingDay: day(input.nextDueDate),
        startDate: input.nextDueDate,
      }),
    });
  },

  async setStatus(id, status) {
    await delay();
    return save({ ...find(id), status });
  },

  async remove(id) {
    await delay();
    find(id);
    write(read().filter((x) => x.id !== id));
  },

  async pay(id, { amount, paidOn, note, accountId }) {
    await delay();
    const b = active(id);
    const expense = await expenseService.create({
      title: b.name,
      amount,
      categoryId: b.categoryId,
      date: paidOn,
      note: note ?? null,
      accountId: accountId === undefined ? (b.accountId ?? null) : accountId,
    });
    const due = b.nextDueDate;
    const bill = save({
      ...b,
      nextDueDate: shiftBillingDate(due, b.intervalMonths, b.billingDay),
      payments: {
        ...b.payments,
        [due]: { expenseId: expense.id, amount, paidOn },
      },
    });
    return { bill, expense };
  },

  async skip(id) {
    await delay();
    const b = active(id);
    return save({
      ...b,
      nextDueDate: shiftBillingDate(
        b.nextDueDate,
        b.intervalMonths,
        b.billingDay,
      ),
    });
  },

  async undo(id) {
    await delay();
    const b = find(id);
    const previous = shiftBillingDate(
      b.nextDueDate,
      -b.intervalMonths,
      b.billingDay,
    );
    if (previous < b.startDate) throw new HttpError(409, "Nothing to undo");
    const { [previous]: payment, ...payments } = b.payments;
    if (payment)
      await expenseService.remove(payment.expenseId).catch(() => undefined);
    const bill = save({ ...b, nextDueDate: previous, payments });
    return { bill, removedExpense: !!payment };
  },
};
