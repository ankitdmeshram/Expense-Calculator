import { mockCategoryStore, MOCK_FALLBACK_CATEGORY_ID } from '@/features/categories';
import { expenseService } from '@/features/expenses';
import { HttpError } from '@/services/http/httpClient';
import { tokenStorage } from '@/services/storage/tokenStorage';
import { monthsBetween, shiftBillingDate } from '@/shared/utils/dueDates';
import type { Loan, LoanInput, LoanMovement, LoanMovementInput } from '../types/loan.types';
import { emiFor } from '../utils/amortization';
import {
  dueDateOf,
  dueOf,
  emiOf,
  flexiEmi,
  limitAfter,
  limitOn,
  movementSign,
  usedOn,
  type FlexiMove,
  type FlexiTerms,
} from '../utils/flexi';
import { previewLoan } from '../utils/loans';
import type { LoanService } from './loanService.types';

/**
 * In-browser stand-in for the backend (VITE_USE_MOCK_API=true). Development/demo only.
 * Payments go through the (mock) expense service, so they show up as expenses like the real thing.
 */
const delay = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));

type StoredMove = FlexiMove & { id: string; accountId: string | null; dueDate: string | null; note: string | null };

type Stored = Omit<LoanInput, 'emi' | 'instalmentsPaid' | 'openingOutstanding'> & {
  id: string;
  emi: number;
  emiDay: number;
  startDate: string;
  nextDueDate: string;
  createdAt: string;
  /** due date → the expense that paid it */
  payments: Record<string, { expenseId: string; amount: number }>;
  /** Flexi: oldest first. */
  movements: StoredMove[];
};

const round = (n: number) => Math.round(n * 100) / 100;
const termsOf = (s: Stored): FlexiTerms => ({ ...s, interestOnlyMonths: s.interestOnlyMonths ?? 0 });
const sumOf = (moves: StoredMove[], kinds: FlexiMove['kind'][]) =>
  round(moves.filter((m) => kinds.includes(m.kind)).reduce((sum, m) => sum + m.amount, 0));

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
  kind: i.kind,
  interestOnlyMonths: i.kind === 'flexi' ? i.interestOnlyMonths : 0,
  principal: i.principal,
  disbursedAmount: i.kind === 'flexi' ? null : i.disbursedAmount,
  annualRate: i.annualRate,
  tenureMonths: i.tenureMonths,
  categoryId: i.categoryId,
  firstEmiDate: i.firstEmiDate,
  accountId: i.accountId,
  note: i.note,
});

function toLoan(stored: Stored): Loan {
  const s = { ...stored, kind: stored.kind ?? 'emi', interestOnlyMonths: stored.interestOnlyMonths ?? 0 };
  const { categoryId, accountId, payments, movements: moves = [], ...rest } = s;
  const category = mockCategoryStore.find(categoryId) ?? mockCategoryStore.find(MOCK_FALLBACK_CATEGORY_ID)!;
  const paid = Object.values(payments);
  // The mock doesn't know accounts' names: keep the id, name it generically.
  const account = accountId ? { id: accountId, name: 'Account', type: 'bank' } : null;
  const totalPaid = paid.reduce((sum, p) => sum + p.amount, 0);
  if (s.kind === 'flexi') {
    const terms = termsOf(s);
    const instalments = s.tenureMonths;
    const instalmentsPaid = Math.min(Math.max(monthsBetween(s.firstEmiDate, s.nextDueDate), 0), instalments);
    const completed = instalmentsPaid >= instalments;
    const next = completed ? null : dueOf(terms, moves, instalmentsPaid);
    const used = usedOn(moves, '9999-12-31');
    const limit = limitOn(terms, moves, new Date().toISOString().slice(0, 10));
    const interestPaid = round(Math.max(0, totalPaid - sumOf(moves, ['principal'])));
    return {
      ...rest,
      category,
      account,
      paidCount: paid.length,
      totalPaid,
      instalments,
      instalmentsPaid,
      nextAmount: next?.amount ?? null,
      endDate: dueDateOf(terms, instalments - 1),
      completed,
      outstanding: used,
      principalPaid: sumOf(moves, ['repayment', 'principal']),
      interestPaid,
      totalInterest: interestPaid,
      totalPayable: round(totalPaid + used),
      amountLent: s.principal,
      undisbursed: 0,
      flexi: {
        used,
        limit,
        available: round(Math.max(0, limit - used)),
        nextInterest: next?.interest ?? 0,
        nextPrincipal: next?.principal ?? 0,
        nextLimit: next ? limitAfter(terms, moves, instalmentsPaid) : 0,
        emi: completed ? 0 : emiOf(terms, moves, Math.max(instalmentsPaid, s.interestOnlyMonths)),
        opening: sumOf(moves, ['opening']),
        withdrawn: sumOf(moves, ['opening', 'withdrawal']),
        repaid: sumOf(moves, ['repayment']),
      },
    };
  }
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
    totalPaid,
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
    flexi: null,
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
  if (input.kind === 'flexi') {
    if (input.interestOnlyMonths >= input.tenureMonths) {
      throw invalid('interestOnlyMonths', 'Must be less than the tenure');
    }
    if ((input.openingOutstanding ?? 0) > input.principal) {
      throw invalid('openingOutstanding', 'Can’t be more than the limit');
    }
    if (input.instalmentsPaid >= input.tenureMonths) {
      throw invalid('instalmentsPaid', `This loan has only ${input.tenureMonths} dues`);
    }
    return {
      emi: flexiEmi(input),
      next: shiftBillingDate(input.firstEmiDate, input.instalmentsPaid, day(input.firstEmiDate)),
    };
  }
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

/** A flexi loan's opening movement: what is owed from the start of the current due period. */
const openingOf = (input: LoanInput, next: string, before?: StoredMove): StoredMove[] =>
  input.kind === 'flexi'
    ? [
        {
          id: before?.id ?? crypto.randomUUID(),
          kind: 'opening',
          amount: input.openingOutstanding ?? before?.amount ?? 0,
          date: shiftBillingDate(next, -1, day(next)),
          accountId: null,
          dueDate: null,
          note: null,
        },
      ]
    : [];

function findFlexi(id: string): Stored {
  const s = find(id);
  if (s.kind !== 'flexi') throw new HttpError(409, 'Only a flexi loan has withdrawals and repayments.');
  return s;
}

const money = (n: number) => `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

async function move(id: string, kind: 'withdrawal' | 'repayment', input: LoanMovementInput): Promise<Loan> {
  await delay();
  const s = findFlexi(id);
  const moves = s.movements ?? [];
  if (kind === 'withdrawal') {
    const available = round(limitOn(termsOf(s), moves, input.date) - usedOn(moves, input.date));
    if (input.amount > available) throw invalid('amount', `Only ${money(Math.max(0, available))} can be withdrawn`);
  } else if (input.amount > usedOn(moves, input.date)) {
    throw invalid('amount', `More than the ${money(usedOn(moves, input.date))} owed then`);
  }
  const added: StoredMove = {
    id: crypto.randomUUID(),
    kind,
    amount: input.amount,
    date: input.date,
    accountId: input.accountId === undefined ? (s.accountId ?? null) : input.accountId,
    dueDate: null,
    note: input.note ?? null,
  };
  return save({ ...s, movements: [...moves, added].sort((a, b) => a.date.localeCompare(b.date)) });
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
      movements: openingOf(input, next),
      createdAt: new Date().toISOString(),
    };
    write([...read(), s]);
    return toLoan(s);
  },

  async update(id, input) {
    await delay();
    const s = find(id);
    if (s.kind === 'flexi' && input.kind !== 'flexi') {
      throw invalid('kind', 'A flexi loan can’t be changed back to EMIs. Delete it and add it again instead.');
    }
    const { emi, next } = check(input);
    const fields = fieldsOf(input);
    const moved = next !== s.nextDueDate || input.firstEmiDate !== s.firstEmiDate;
    const moves = s.movements ?? [];
    const before = moves.find((m) => m.kind === 'opening');
    return save({
      ...s,
      ...fields,
      movements: [...openingOf(input, next, before), ...moves.filter((m) => m.kind !== 'opening')].sort((a, b) =>
        a.date.localeCompare(b.date),
      ),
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
    const due = s.nextDueDate;
    const moves = s.movements ?? [];
    let principal = 0;
    if (s.kind === 'flexi') {
      const next = dueOf(termsOf(s), moves, loan.instalmentsPaid);
      if (amount === 0 && next.amount > 0) throw invalid('amount', `About ${money(next.amount)} is due`);
      principal = round(Math.min(Math.max(0, amount - next.interest), next.owed));
    } else if (amount === 0) {
      throw invalid('amount', 'Amount must be more than 0');
    }
    const suffix = ` · ${s.kind === 'flexi' ? 'Due' : 'EMI'} ${loan.instalmentsPaid + 1}/${loan.instalments}`;
    const expense =
      amount > 0
        ? await expenseService.create({
            title: s.name.slice(0, 100 - suffix.length) + suffix,
            amount,
            categoryId: s.categoryId,
            date: paidOn,
            note: note ?? null,
            accountId: accountId === undefined ? (s.accountId ?? null) : accountId,
          })
        : null;
    const principalMove: StoredMove[] = principal
      ? [
          {
            id: crypto.randomUUID(),
            kind: 'principal',
            amount: principal,
            date: due,
            accountId: null,
            dueDate: due,
            note: null,
          },
        ]
      : [];
    const updated = save({
      ...s,
      nextDueDate: shiftBillingDate(due, 1, s.emiDay),
      payments: expense ? { ...s.payments, [due]: { expenseId: expense.id, amount } } : s.payments,
      movements: [...moves, ...principalMove],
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
    const movements = (s.movements ?? []).filter((m) => m.dueDate !== previous);
    return { loan: save({ ...s, nextDueDate: previous, payments, movements }), removedExpense: !!payment };
  },

  async movements(id) {
    await delay();
    let used = 0;
    return (findFlexi(id).movements ?? [])
      .map((m): LoanMovement => ({
        id: m.id,
        kind: m.kind,
        amount: m.amount,
        date: m.date,
        account: m.accountId ? { id: m.accountId, name: 'Account' } : null,
        dueDate: m.dueDate,
        note: m.note,
        usedAfter: (used = round(used + movementSign(m.kind) * m.amount)),
      }))
      .reverse();
  },

  withdraw: (id, input) => move(id, 'withdrawal', input),
  repay: (id, input) => move(id, 'repayment', input),

  async deleteMovement(id, movementId) {
    await delay();
    const s = findFlexi(id);
    const moves = s.movements ?? [];
    const target = moves.find((m) => m.id === movementId);
    if (!target || (target.kind !== 'withdrawal' && target.kind !== 'repayment')) {
      throw new HttpError(404, 'No such withdrawal or repayment');
    }
    return save({ ...s, movements: moves.filter((m) => m !== target) });
  },
};
