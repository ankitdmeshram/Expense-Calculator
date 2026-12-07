import { mockCategoryStore, MOCK_FALLBACK_CATEGORY_ID } from '@/features/categories';
import { expenseService } from '@/features/expenses';
import { HttpError } from '@/services/http/httpClient';
import { tokenStorage } from '@/services/storage/tokenStorage';
import { monthsBetween, shiftBillingDate } from '@/shared/utils/dueDates';
import type { Loan, LoanInput } from '../types/loan.types';
import { emiFor } from '../utils/amortization';
import { previewLoan } from '../utils/loans';
import type { LoanService } from './loanService.types';

/**
 * In-browser stand-in for the backend (VITE_USE_MOCK_API=true). Development/demo only.
 * Payments go through the (mock) expense service, so they show up as expenses like the real thing.
 */
const delay = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));

type Stored = Omit<LoanInput, 'emi' | 'instalmentsPaid'> & {
  id: string;
  emi: number;
  emiDay: number;
  startDate: string;
  nextDueDate: string;
  createdAt: string;
  /** due date → the expense that paid it */
  payments: Record<string, { expenseId: string; amount: number }>;
};

function key(): string {
  const token = tokenStorage.get();
  if (!token) throw new HttpError(401, 'Authentication required');
  return `ea.mock.loans.${token}`;
}
const read = (): Stored[] => JSON.parse(localStorage.getItem(key()) ?? '[]') as Stored[];
const write = (items: Stored[]) => localStorage.setItem(key(), JSON.stringify(items));
const day = (date: string) => Number(date.slice(8, 10));

/** What is stored from the form (the count of EMIs paid becomes `nextDueDate` instead). */
const fieldsOf = (i: LoanInput) => ({
  name: i.name,
  type: i.type,
  principal: i.principal,
  disbursedAmount: i.disbursedAmount,
  annualRate: i.annualRate,
  tenureMonths: i.tenureMonths,
  categoryId: i.categoryId,
  firstEmiDate: i.firstEmiDate,
  accountId: i.accountId,
  note: i.note,
});

function toLoan(s: Stored): Loan {
  const { categoryId, accountId, payments, ...rest } = s;
  const category = mockCategoryStore.find(categoryId) ?? mockCategoryStore.find(MOCK_FALLBACK_CATEGORY_ID)!;
  const paid = Object.values(payments);
  // The mock doesn't know accounts' names: keep the id, name it generically.
  const account = accountId ? { id: accountId, name: 'Account', type: 'bank' } : null;
  const amountLent = s.disbursedAmount ?? s.principal;
  const preview = previewLoan(
    { ...s, principal: amountLent },
    Math.max(monthsBetween(s.firstEmiDate, s.nextDueDate), 0),
  );
  const instalmentsPaid = Math.min(Math.max(monthsBetween(s.firstEmiDate, s.nextDueDate), 0), preview.instalments);
  return {
    ...rest,
    category,
    account,
    paidCount: paid.length,
    totalPaid: paid.reduce((sum, p) => sum + p.amount, 0),
    instalments: preview.instalments,
    instalmentsPaid,
    nextAmount: preview.schedule[instalmentsPaid]?.payment ?? null,
    endDate: shiftBillingDate(s.firstEmiDate, preview.instalments - 1, s.emiDay),
    completed: instalmentsPaid >= preview.instalments,
    outstanding: preview.outstanding,
    principalPaid: preview.principalPaid,
    interestPaid: preview.interestPaid,
    totalInterest: preview.totalInterest,
    totalPayable: preview.totalPayable,
    amountLent,
    undisbursed: Math.round((s.principal - amountLent) * 100) / 100,
  };
}

function find(id: string): Stored {
  const s = read().find((x) => x.id === id);
  if (!s) throw new HttpError(404, 'Loan not found');
  return s;
}

function save(s: Stored): Loan {
  write(read().map((x) => (x.id === s.id ? s : x)));
  return toLoan(s);
}

const invalid = (field: string, message: string) =>
  new HttpError(422, 'Validation failed', { details: { [field]: [message] } });

/** Same checks as the backend; returns the EMI to store and the next EMI date. */
function check(input: LoanInput) {
  if (!mockCategoryStore.find(input.categoryId)) throw invalid('categoryId', 'Pick a category');
  if (input.disbursedAmount !== null && input.disbursedAmount > input.principal) {
    throw invalid('disbursedAmount', 'Can’t be more than the sanctioned amount');
  }
  const lent = input.disbursedAmount ?? input.principal;
  const required = emiFor(lent, input.annualRate, input.tenureMonths);
  const emi = input.emi ?? required;
  const { schedule } = previewLoan({ ...input, principal: lent, emi }, 0);
  const last = schedule[schedule.length - 1]!;
  if (schedule.length === input.tenureMonths && last.payment > emi + Math.max(1, emi * 0.01)) {
    throw invalid(
      'emi',
      `Too low to repay this loan in ${input.tenureMonths} months: it needs about ${required.toFixed(2)}`,
    );
  }
  if (input.instalmentsPaid > schedule.length)
    throw invalid('instalmentsPaid', `This loan has only ${schedule.length} EMIs`);
  return { emi, next: shiftBillingDate(input.firstEmiDate, input.instalmentsPaid, day(input.firstEmiDate)) };
}

export const mockLoanService: LoanService = {
  async list() {
    await delay();
    const loans = read()
      .map(toLoan)
      .sort((a, b) => a.nextDueDate.localeCompare(b.nextDueDate) || a.name.localeCompare(b.name));
    return [...loans.filter((l) => !l.completed), ...loans.filter((l) => l.completed)];
  },

  async create(input) {
    await delay();
    const { emi, next } = check(input);
    const fields = fieldsOf(input);
    const s: Stored = {
      ...fields,
      emi,
      id: crypto.randomUUID(),
      emiDay: day(input.firstEmiDate),
      startDate: next,
      nextDueDate: next,
      payments: {},
      createdAt: new Date().toISOString(),
    };
    write([...read(), s]);
    return toLoan(s);
  },

  async update(id, input) {
    await delay();
    const s = find(id);
    const { emi, next } = check(input);
    const fields = fieldsOf(input);
    const moved = next !== s.nextDueDate || input.firstEmiDate !== s.firstEmiDate;
    return save({
      ...s,
      ...fields,
      emi,
      emiDay: day(input.firstEmiDate),
      nextDueDate: next,
      startDate: moved ? next : s.startDate,
    });
  },

  async remove(id) {
    await delay();
    find(id);
    write(read().filter((x) => x.id !== id));
  },

  async pay(id, { amount, paidOn, note, accountId }) {
    await delay();
    const s = find(id);
    const loan = toLoan(s);
    if (loan.completed) throw new HttpError(409, 'This loan is already repaid.');
    const suffix = ` · EMI ${loan.instalmentsPaid + 1}/${loan.instalments}`;
    const expense = await expenseService.create({
      title: s.name.slice(0, 100 - suffix.length) + suffix,
      amount,
      categoryId: s.categoryId,
      date: paidOn,
      note: note ?? null,
      accountId: accountId === undefined ? (s.accountId ?? null) : accountId,
    });
    const due = s.nextDueDate;
    const updated = save({
      ...s,
      nextDueDate: shiftBillingDate(due, 1, s.emiDay),
      payments: { ...s.payments, [due]: { expenseId: expense.id, amount } },
    });
    return { loan: updated, expense };
  },

  async undo(id) {
    await delay();
    const s = find(id);
    const previous = shiftBillingDate(s.nextDueDate, -1, s.emiDay);
    if (previous < s.startDate) throw new HttpError(409, 'Nothing to undo');
    const { [previous]: payment, ...payments } = s.payments;
    if (payment) await expenseService.remove(payment.expenseId).catch(() => undefined);
    return { loan: save({ ...s, nextDueDate: previous, payments }), removedExpense: !!payment };
  },
};
