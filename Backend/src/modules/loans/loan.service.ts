import { AppError } from '../../shared/errors/AppError.js';
import type { AccountRepository } from '../accounts/account.repository.js';
import { checkAccountChoice, resolvePayFrom } from '../accounts/accountChoice.js';
import type { CategoryRepository } from '../categories/category.repository.js';
import type { ExpenseRepository } from '../expenses/expense.repository.js';
import { toPublicExpense, type PublicExpense } from '../expenses/expense.types.js';
import { dayOfMonth, shiftBillingDate } from '../subscriptions/billing.js';
import { amortize, emiFor, standing } from './amortization.js';
import {
  dueDateOf,
  dueOf,
  emiOf,
  flexiEmi,
  limitAfter,
  limitOn,
  movementSign,
  usedOn,
  type FlexiTerms,
  type LoanMovement,
} from './flexi.js';
import type { LoanRepository, LoanSchedule, Opening } from './loan.repository.js';
import type { LoanDto, LoanMovementDto, LoanPayDto } from './loan.schemas.js';
import type { LoanData, LoanEntity, PublicLoan } from './loan.types.js';

const ALREADY_PAID = 'This EMI was just paid or undone (maybe on another device). Reload and try again.';

const round = (n: number) => Math.round(n * 100) / 100;
const serverToday = () => new Date().toISOString().slice(0, 10);
/** The user's today can be a day ahead of the server's (time zones): allow dates up to then. */
const latestAllowed = () => new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
const rupees = (n: number) => `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Whole months from `from`'s month to `to`'s month. */
const monthsBetween = (from: string, to: string) => {
  const index = (d: string) => Number(d.slice(0, 4)) * 12 + Number(d.slice(5, 7));
  return index(to) - index(from);
};

/**
 * What the EMIs are worked out on: the amount disbursed so far (e.g. an under-construction home paid out in
 * stages), or the whole sanctioned amount when no disbursed amount is given.
 */
const lentOf = (loan: { principal: number; disbursedAmount: number | null }) => loan.disbursedAmount ?? loan.principal;

const termsOf = (loan: Omit<LoanEntity, 'userId' | 'movements'> | LoanEntity): FlexiTerms => ({
  principal: loan.principal,
  annualRate: loan.annualRate,
  tenureMonths: loan.tenureMonths,
  interestOnlyMonths: loan.interestOnlyMonths,
  firstEmiDate: loan.firstEmiDate,
  emiDay: loan.emiDay,
});

const sumOf = (movements: LoanMovement[], kinds: LoanMovement['kind'][]) =>
  round(movements.filter((m) => kinds.includes(m.kind)).reduce((sum, m) => sum + m.amount, 0));

/** The stored loan plus where it stands today (outstanding, interest paid, …), from its schedule or movements. */
export function toPublicLoan({ userId: _userId, movements, ...loan }: LoanEntity, today = serverToday()): PublicLoan {
  const paidSoFar = (count: number) => Math.min(Math.max(monthsBetween(loan.firstEmiDate, loan.nextDueDate), 0), count);
  if (loan.kind === 'flexi') {
    const terms = termsOf(loan);
    const instalments = loan.tenureMonths;
    const instalmentsPaid = paidSoFar(instalments);
    const completed = instalmentsPaid >= instalments;
    const next = completed ? null : dueOf(terms, movements, instalmentsPaid);
    // Everything recorded counts (a due paid early lowers it at once).
    const used = usedOn(movements, '9999-12-31');
    const limit = limitOn(terms, movements, today);
    const principalPaid = sumOf(movements, ['repayment', 'principal']);
    const interestPaid = round(Math.max(0, loan.totalPaid - sumOf(movements, ['principal'])));
    return {
      ...loan,
      instalments,
      instalmentsPaid,
      nextAmount: next?.amount ?? null,
      endDate: dueDateOf(terms, instalments - 1),
      completed,
      outstanding: used,
      principalPaid,
      interestPaid,
      totalInterest: interestPaid,
      totalPayable: round(loan.totalPaid + used),
      amountLent: loan.principal,
      undisbursed: 0,
      flexi: {
        used,
        limit,
        available: round(Math.max(0, limit - used)),
        nextInterest: next?.interest ?? 0,
        nextPrincipal: next?.principal ?? 0,
        nextLimit: next ? limitAfter(terms, movements, instalmentsPaid) : 0,
        emi: completed ? 0 : emiOf(terms, movements, Math.max(instalmentsPaid, loan.interestOnlyMonths)),
        opening: sumOf(movements, ['opening']),
        withdrawn: sumOf(movements, ['opening', 'withdrawal']),
        repaid: sumOf(movements, ['repayment']),
      },
    };
  }
  const amountLent = lentOf(loan);
  const schedule = amortize(amountLent, loan.annualRate, loan.tenureMonths, loan.emi);
  const instalments = schedule.length;
  const instalmentsPaid = paidSoFar(instalments);
  return {
    ...loan,
    instalments,
    instalmentsPaid,
    nextAmount: schedule[instalmentsPaid]?.payment ?? null,
    endDate: shiftBillingDate(loan.firstEmiDate, instalments - 1, loan.emiDay),
    completed: instalmentsPaid >= instalments,
    ...standing(schedule, instalmentsPaid),
    amountLent,
    undisbursed: round(loan.principal - amountLent),
    flexi: null,
  };
}

/** A flexi loan's movement as listed: with the account's name and the outstanding after it. */
export interface PublicLoanMovement {
  id: string;
  kind: LoanMovement['kind'];
  amount: number;
  date: string;
  account: { id: string; name: string } | null;
  dueDate: string | null;
  note: string | null;
  usedAfter: number;
}

/** Loan rules. Knows nothing about HTTP or Knex. */
export class LoanService {
  constructor(
    private readonly loans: LoanRepository,
    private readonly categories: Pick<CategoryRepository, 'findAccessible'>,
    private readonly expenses: Pick<ExpenseRepository, 'findById'>,
    private readonly accounts: Pick<AccountRepository, 'findById' | 'list'>,
  ) {}

  /** Loans still being repaid first (soonest EMI first), then repaid ones. */
  async list(userId: string): Promise<PublicLoan[]> {
    const loans = (await this.loans.list(userId)).map((l) => toPublicLoan(l));
    return [...loans.filter((l) => !l.completed), ...loans.filter((l) => l.completed)];
  }

  /** EMIs before the next one count as paid outside the app; "undo" history starts at it. */
  async create(userId: string, dto: LoanDto): Promise<PublicLoan> {
    const data = await this.toData(userId, dto);
    const next = this.nextDue(data, dto.instalmentsPaid);
    const schedule = { emiDay: dayOfMonth(data.firstEmiDate), startDate: next, nextDueDate: next };
    const opening =
      data.kind === 'flexi' ? { amount: dto.openingOutstanding ?? 0, date: this.periodStart(next) } : null;
    return toPublicLoan(await this.loans.create(userId, data, schedule, opening));
  }

  /**
   * Replaces every field. If that moves the next EMI (a different first EMI date, or a different count of
   * EMIs paid), tracking restarts there: "undo" won't step back onto dates from the old schedule.
   * A regular loan can become a flexi one (what is owed then is its opening amount); not the other way round.
   */
  async update(userId: string, id: string, dto: LoanDto): Promise<PublicLoan> {
    const current = await this.find(userId, id);
    if (current.kind === 'flexi' && dto.kind !== 'flexi') {
      throw AppError.validation({
        kind: ['A flexi loan can’t be changed back to EMIs. Delete it and add it again instead.'],
      });
    }
    const data = await this.toData(userId, dto, current.account?.id);
    const next = this.nextDue(data, dto.instalmentsPaid);
    const moved = next !== current.nextDueDate || data.firstEmiDate !== current.firstEmiDate;
    const schedule: LoanSchedule = {
      emiDay: dayOfMonth(data.firstEmiDate),
      startDate: moved ? next : current.startDate,
      nextDueDate: next,
    };
    let opening: Opening | null = null;
    if (data.kind === 'flexi') {
      const before = current.movements.find((m) => m.kind === 'opening');
      opening = {
        amount: dto.openingOutstanding ?? before?.amount ?? 0,
        date: before && !moved ? before.date : this.periodStart(next),
      };
    }
    const updated = await this.loans.update(userId, id, data, schedule, opening);
    if (!updated) throw this.notFound();
    return toPublicLoan(updated);
  }

  /** Expenses already paid for it stay (they were real payments); they just lose the link. */
  async delete(userId: string, id: string): Promise<void> {
    if (!(await this.loans.delete(userId, id))) throw this.notFound();
  }

  /**
   * Records an expense for the next EMI and moves on to the one after. It is paid from `accountId`, or the
   * loan's own account (if still open) when that is left out. A flexi due: what is paid beyond its interest
   * lowers the outstanding; a due of nothing (nothing used) can be marked with 0, recording no expense.
   */
  async pay(
    userId: string,
    id: string,
    { amount, paidOn, note, accountId }: LoanPayDto,
  ): Promise<{ loan: PublicLoan; expense: PublicExpense | null }> {
    const entity = await this.find(userId, id);
    const loan = toPublicLoan(entity);
    if (loan.completed) throw AppError.conflict('This loan is already repaid.');
    let principal = 0;
    if (entity.kind === 'flexi') {
      const due = dueOf(termsOf(entity), entity.movements, loan.instalmentsPaid);
      if (amount === 0 && due.amount > 0) {
        throw AppError.validation({ amount: [`About ${rupees(due.amount)} is due: enter what you paid`] });
      }
      principal = round(Math.min(Math.max(0, amount - due.interest), due.owed));
    } else if (amount === 0) {
      throw AppError.validation({ amount: ['Amount must be more than 0'] });
    }
    const from = await resolvePayFrom(this.accounts, userId, accountId, entity.account?.id);
    const label = entity.kind === 'flexi' ? 'Due' : 'EMI';
    const suffix = ` · ${label} ${loan.instalmentsPaid + 1}/${loan.instalments}`;
    const payment =
      amount > 0
        ? {
            title: entity.name.slice(0, 100 - suffix.length) + suffix,
            amount,
            categoryId: entity.category.id,
            date: paidOn,
            accountId: from,
            note,
          }
        : null;
    const next = shiftBillingDate(entity.nextDueDate, 1, entity.emiDay);
    const expenseId = await this.loans.advance(userId, id, entity.nextDueDate, next, payment, principal);
    if (expenseId === null) throw AppError.conflict(ALREADY_PAID);
    const expense = expenseId ? await this.expenses.findById(userId, expenseId) : null;
    return { loan: await this.reload(userId, id), expense: expense ? toPublicExpense(expense) : null };
  }

  /** Steps back one EMI: undoes the last "Mark paid" and deletes its expense. */
  async undo(userId: string, id: string): Promise<{ loan: PublicLoan; removedExpense: boolean }> {
    const loan = await this.find(userId, id);
    const previous = shiftBillingDate(loan.nextDueDate, -1, loan.emiDay);
    if (previous < loan.startDate) throw AppError.conflict('Nothing to undo');
    const result = await this.loans.rewind(userId, id, loan.nextDueDate, previous);
    if (!result) throw AppError.conflict(ALREADY_PAID);
    return { loan: await this.reload(userId, id), removedExpense: result.removedExpense };
  }

  /** A flexi loan's movements, newest first, each with the outstanding after it. */
  async movements(userId: string, id: string): Promise<PublicLoanMovement[]> {
    const loan = await this.findFlexi(userId, id);
    const names = new Map((await this.accounts.list(userId)).map((a) => [a.id, a.name]));
    let used = 0;
    return loan.movements
      .map((m) => {
        used = round(used + movementSign(m.kind) * m.amount);
        const name = m.accountId ? names.get(m.accountId) : undefined;
        return {
          id: m.id,
          kind: m.kind,
          amount: m.amount,
          date: m.date,
          account: m.accountId && name ? { id: m.accountId, name } : null,
          dueDate: m.dueDate,
          note: m.note,
          usedAfter: used,
        };
      })
      .reverse();
  }

  /**
   * Money taken out of a flexi loan (into `accountId`, or the loan's account when left out) or paid into it.
   * A withdrawal must fit in what is available that day; a repayment can't take the outstanding below 0.
   */
  async move(
    userId: string,
    id: string,
    kind: 'withdrawal' | 'repayment',
    { amount, date, accountId, note }: LoanMovementDto,
  ): Promise<PublicLoan> {
    const loan = await this.findFlexi(userId, id);
    const terms = termsOf(loan);
    if (date > latestAllowed()) throw AppError.validation({ date: ['Can’t be in the future'] });
    const opening = loan.movements.find((m) => m.kind === 'opening');
    if (opening && date < opening.date) {
      throw AppError.validation({ date: [`Pick a day from ${opening.date} on, when tracking started`] });
    }
    if (date > dueDateOf(terms, terms.tenureMonths - 1)) {
      throw AppError.validation({ date: ['That’s after the loan’s last due'] });
    }
    if (kind === 'withdrawal') {
      const available = round(limitOn(terms, loan.movements, date) - usedOn(loan.movements, date));
      if (amount > available) {
        throw AppError.validation({
          amount: [available > 0 ? `Only ${rupees(available)} can be withdrawn that day` : 'Nothing is available then'],
        });
      }
    } else {
      const added: LoanMovement = {
        id: '',
        kind,
        amount,
        date,
        accountId: null,
        dueDate: null,
        note: null,
        createdAt: new Date(),
      };
      if (this.goesNegative([...loan.movements, added], date)) {
        throw AppError.validation({ amount: [`More than the ${rupees(usedOn(loan.movements, date))} owed then`] });
      }
    }
    const account = await resolvePayFrom(this.accounts, userId, accountId, loan.account?.id);
    await this.loans.addMovement(userId, id, { kind, amount, date, accountId: account, note });
    return this.reload(userId, id);
  }

  /** Deletes a withdrawal or repayment, unless that leaves less than nothing owed at some point. */
  async deleteMovement(userId: string, id: string, movementId: string): Promise<PublicLoan> {
    const loan = await this.findFlexi(userId, id);
    const movement = loan.movements.find((m) => m.id === movementId);
    if (!movement || (movement.kind !== 'withdrawal' && movement.kind !== 'repayment')) {
      throw AppError.notFound('No such withdrawal or repayment');
    }
    if (
      this.goesNegative(
        loan.movements.filter((m) => m !== movement),
        movement.date,
      )
    ) {
      throw AppError.conflict('Repayments after it would then be more than what was owed. Delete those first.');
    }
    await this.loans.deleteMovement(userId, id, movementId);
    return this.reload(userId, id);
  }

  /** Whether the outstanding drops below 0 on `from` or on any later movement's day. */
  private goesNegative(movements: LoanMovement[], from: string) {
    const days = [from, ...movements.filter((m) => m.date > from).map((m) => m.date)];
    return days.some((d) => usedOn(movements, d) < 0);
  }

  private nextDue(data: LoanData, paid: number) {
    return shiftBillingDate(data.firstEmiDate, paid, dayOfMonth(data.firstEmiDate));
  }

  /** The day the due period ending on `due` starts (the previous due date): a flexi loan's opening day. */
  private periodStart(due: string) {
    return shiftBillingDate(due, -1, dayOfMonth(due));
  }

  private async find(userId: string, id: string): Promise<LoanEntity> {
    const loan = await this.loans.findById(userId, id);
    if (!loan) throw this.notFound();
    return loan;
  }

  private async findFlexi(userId: string, id: string): Promise<LoanEntity> {
    const loan = await this.find(userId, id);
    if (loan.kind !== 'flexi') throw AppError.conflict('Only a flexi loan has withdrawals and repayments.');
    return loan;
  }

  private async reload(userId: string, id: string) {
    return toPublicLoan(await this.find(userId, id));
  }

  /**
   * The category must be a built-in or one of the user's own. EMI loans: a missing EMI is calculated; a given
   * one must repay the loan within the tenure (a rupee or so below the exact figure is fine: banks round).
   * Flexi loans: the EMI is that of the whole limit after the interest-only months.
   */
  private async toData(
    userId: string,
    { note, emi, instalmentsPaid, accountId, openingOutstanding, ...dto }: LoanDto,
    keptAccount?: string,
  ): Promise<LoanData> {
    if (!(await this.categories.findAccessible(userId, dto.categoryId))) {
      throw AppError.validation({ categoryId: ['Pick a category'] });
    }
    await checkAccountChoice(this.accounts, userId, accountId, 'accountId', [keptAccount]);
    const common = { accountId: accountId ?? null, note: note ?? null };
    if (dto.kind === 'flexi') {
      if (dto.interestOnlyMonths >= dto.tenureMonths) {
        throw AppError.validation({ interestOnlyMonths: ['Must be less than the tenure'] });
      }
      if ((openingOutstanding ?? 0) > dto.principal) {
        throw AppError.validation({ openingOutstanding: ['Can’t be more than the limit'] });
      }
      if (instalmentsPaid >= dto.tenureMonths) {
        throw AppError.validation({ instalmentsPaid: [`This loan has only ${dto.tenureMonths} dues`] });
      }
      return { ...dto, ...common, disbursedAmount: null, emi: flexiEmi(dto) };
    }
    if (dto.disbursedAmount !== null && dto.disbursedAmount > dto.principal) {
      throw AppError.validation({ disbursedAmount: ['Can’t be more than the sanctioned amount'] });
    }
    const lent = lentOf(dto);
    const required = emiFor(lent, dto.annualRate, dto.tenureMonths);
    const chosen = emi ?? required;
    const schedule = amortize(lent, dto.annualRate, dto.tenureMonths, chosen);
    const last = schedule[schedule.length - 1]!;
    if (schedule.length === dto.tenureMonths && last.payment > chosen + Math.max(1, chosen * 0.01)) {
      throw AppError.validation({
        emi: [`Too low to repay this loan in ${dto.tenureMonths} months: it needs about ${required.toFixed(2)}`],
      });
    }
    if (instalmentsPaid > schedule.length) {
      throw AppError.validation({ instalmentsPaid: [`This loan has only ${schedule.length} EMIs`] });
    }
    return { ...dto, ...common, interestOnlyMonths: 0, emi: chosen };
  }

  private notFound() {
    return AppError.notFound('Loan not found');
  }
}
