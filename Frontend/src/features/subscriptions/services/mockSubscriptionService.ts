import { mockCategoryStore, MOCK_FALLBACK_CATEGORY_ID } from '@/features/categories';
import { expenseService } from '@/features/expenses';
import { HttpError } from '@/services/http/httpClient';
import { tokenStorage } from '@/services/storage/tokenStorage';
import type { Subscription, SubscriptionInput } from '../types/subscription.types';
import { shiftBillingDate } from '@/shared/utils/dueDates';
import type { SubscriptionService } from './subscriptionService.types';

/**
 * In-browser stand-in for the backend (VITE_USE_MOCK_API=true). Development/demo only.
 * Payments go through the (mock) expense service, so they show up as expenses like the real thing.
 */
const delay = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));

type Stored = Omit<Subscription, 'category' | 'account' | 'monthlyCost' | 'paidCount' | 'totalPaid'> & {
  categoryId: string;
  accountId?: string | null;
  /** due date → the expense that paid it */
  payments: Record<string, { expenseId: string; amount: number }>;
};

function key(): string {
  const token = tokenStorage.get();
  if (!token) throw new HttpError(401, 'Authentication required');
  return `ea.mock.subscriptions.${token}`;
}
const read = (): Stored[] => JSON.parse(localStorage.getItem(key()) ?? '[]') as Stored[];
const write = (items: Stored[]) => localStorage.setItem(key(), JSON.stringify(items));

const STATUS_ORDER = { active: 0, paused: 1, cancelled: 2 };

function toSubscription(s: Stored): Subscription {
  const { categoryId, accountId, payments, ...rest } = s;
  const category = mockCategoryStore.find(categoryId) ?? mockCategoryStore.find(MOCK_FALLBACK_CATEGORY_ID)!;
  const paid = Object.values(payments);
  return {
    ...rest,
    category,
    // The mock doesn't know accounts' names: keep the id, name it generically.
    account: accountId ? { id: accountId, name: 'Account', type: 'bank' } : null,
    paidCount: paid.length,
    totalPaid: paid.reduce((sum, p) => sum + p.amount, 0),
    monthlyCost: Math.round((s.amount / s.intervalMonths) * 100) / 100,
  };
}

function find(id: string): Stored {
  const s = read().find((x) => x.id === id);
  if (!s) throw new HttpError(404, 'Subscription not found');
  return s;
}

function save(s: Stored): Subscription {
  write(read().map((x) => (x.id === s.id ? s : x)));
  return toSubscription(s);
}

function active(id: string): Stored {
  const s = find(id);
  if (s.status !== 'active') throw new HttpError(409, `This subscription is ${s.status}. Resume it first.`);
  return s;
}

function check(input: SubscriptionInput) {
  if (!mockCategoryStore.find(input.categoryId)) {
    throw new HttpError(422, 'Validation failed', { details: { categoryId: ['Pick a category'] } });
  }
}

const day = (date: string) => Number(date.slice(8, 10));

export const mockSubscriptionService: SubscriptionService = {
  async list() {
    await delay();
    return read()
      .map(toSubscription)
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
    const { categoryId, ...fields } = input;
    const s: Stored = {
      ...fields,
      id: crypto.randomUUID(),
      categoryId,
      billingDay: day(input.nextDueDate),
      startDate: input.nextDueDate,
      status: 'active',
      payments: {},
      createdAt: new Date().toISOString(),
    };
    write([...read(), s]);
    return toSubscription(s);
  },

  async update(id, input) {
    await delay();
    check(input);
    const s = find(id);
    const rescheduled = input.nextDueDate !== s.nextDueDate || input.intervalMonths !== s.intervalMonths;
    return save({
      ...s,
      ...input,
      ...(rescheduled && { billingDay: day(input.nextDueDate), startDate: input.nextDueDate }),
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
    const s = active(id);
    const expense = await expenseService.create({
      title: s.name,
      amount,
      categoryId: s.categoryId,
      date: paidOn,
      note: note ?? null,
      accountId: accountId === undefined ? (s.accountId ?? null) : accountId,
    });
    const due = s.nextDueDate;
    const subscription = save({
      ...s,
      nextDueDate: shiftBillingDate(due, s.intervalMonths, s.billingDay),
      payments: { ...s.payments, [due]: { expenseId: expense.id, amount } },
    });
    return { subscription, expense };
  },

  async skip(id) {
    await delay();
    const s = active(id);
    return save({ ...s, nextDueDate: shiftBillingDate(s.nextDueDate, s.intervalMonths, s.billingDay) });
  },

  async undo(id) {
    await delay();
    const s = find(id);
    const previous = shiftBillingDate(s.nextDueDate, -s.intervalMonths, s.billingDay);
    if (previous < s.startDate) throw new HttpError(409, 'Nothing to undo');
    const { [previous]: payment, ...payments } = s.payments;
    if (payment) await expenseService.remove(payment.expenseId).catch(() => undefined);
    const subscription = save({ ...s, nextDueDate: previous, payments });
    return { subscription, removedExpense: !!payment };
  },
};
