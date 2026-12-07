import { AppError } from '../../shared/errors/AppError.js';
import type { AccountRepository } from '../accounts/account.repository.js';
import { checkAccountChoice, resolvePayFrom } from '../accounts/accountChoice.js';
import type { CategoryRepository } from '../categories/category.repository.js';
import type { ExpenseRepository } from '../expenses/expense.repository.js';
import { toPublicExpense, type PublicExpense } from '../expenses/expense.types.js';
import { dayOfMonth, shiftBillingDate } from '../subscriptions/billing.js';
import { amortize, emiFor, standing } from './amortization.js';
import type { LoanRepository, LoanSchedule } from './loan.repository.js';
import type { LoanDto, LoanPayDto } from './loan.schemas.js';
import type { LoanData, LoanEntity, PublicLoan } from './loan.types.js';

const ALREADY_PAID = 'This EMI was just paid or undone (maybe on another device). Reload and try again.';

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

/** The stored loan plus where it stands today (outstanding, interest paid, …), from its schedule. */
export function toPublicLoan({ userId: _userId, ...loan }: LoanEntity): PublicLoan {
  const amountLent = lentOf(loan);
  const schedule = amortize(amountLent, loan.annualRate, loan.tenureMonths, loan.emi);
  const instalments = schedule.length;
  const instalmentsPaid = Math.min(Math.max(monthsBetween(loan.firstEmiDate, loan.nextDueDate), 0), instalments);
  return {
    ...loan,
    instalments,
    instalmentsPaid,
    nextAmount: schedule[instalmentsPaid]?.payment ?? null,
    endDate: shiftBillingDate(loan.firstEmiDate, instalments - 1, loan.emiDay),
    completed: instalmentsPaid >= instalments,
    ...standing(schedule, instalmentsPaid),
    amountLent,
    undisbursed: Math.round((loan.principal - amountLent) * 100) / 100,
  };
}

/** Loan rules. Knows nothing about HTTP or Knex. */
export class LoanService {
  constructor(
    private readonly loans: LoanRepository,
    private readonly categories: Pick<CategoryRepository, 'findAccessible'>,
    private readonly expenses: Pick<ExpenseRepository, 'findById'>,
    private readonly accounts: Pick<AccountRepository, 'findById'>,
  ) {}

  /** Loans still being repaid first (soonest EMI first), then repaid ones. */
  async list(userId: string): Promise<PublicLoan[]> {
    const loans = (await this.loans.list(userId)).map(toPublicLoan);
    return [...loans.filter((l) => !l.completed), ...loans.filter((l) => l.completed)];
  }

  /** EMIs before the next one count as paid outside the app; "undo" history starts at it. */
  async create(userId: string, dto: LoanDto): Promise<PublicLoan> {
    const data = await this.toData(userId, dto);
    const next = this.nextDue(data, dto.instalmentsPaid);
    const schedule = { emiDay: dayOfMonth(data.firstEmiDate), startDate: next, nextDueDate: next };
    return toPublicLoan(await this.loans.create(userId, data, schedule));
  }

  /**
   * Replaces every field. If that moves the next EMI (a different first EMI date, or a different count of
   * EMIs paid), tracking restarts there: "undo" won't step back onto dates from the old schedule.
   */
  async update(userId: string, id: string, dto: LoanDto): Promise<PublicLoan> {
    const current = await this.find(userId, id);
    const data = await this.toData(userId, dto, current.account?.id);
    const next = this.nextDue(data, dto.instalmentsPaid);
    const moved = next !== current.nextDueDate || data.firstEmiDate !== current.firstEmiDate;
    const schedule: LoanSchedule = {
      emiDay: dayOfMonth(data.firstEmiDate),
      startDate: moved ? next : current.startDate,
      nextDueDate: next,
    };
    const updated = await this.loans.update(userId, id, data, schedule);
    if (!updated) throw this.notFound();
    return toPublicLoan(updated);
  }

  /** Expenses already paid for it stay (they were real payments); they just lose the link. */
  async delete(userId: string, id: string): Promise<void> {
    if (!(await this.loans.delete(userId, id))) throw this.notFound();
  }

  /**
   * Records an expense for the next EMI and moves on to the one after. It is paid from `accountId`, or the
   * loan's own account (if still open) when that is left out.
   */
  async pay(
    userId: string,
    id: string,
    { amount, paidOn, note, accountId }: LoanPayDto,
  ): Promise<{ loan: PublicLoan; expense: PublicExpense }> {
    const entity = await this.find(userId, id);
    const loan = toPublicLoan(entity);
    if (loan.completed) throw AppError.conflict('This loan is already repaid.');
    const from = await resolvePayFrom(this.accounts, userId, accountId, entity.account?.id);
    const suffix = ` · EMI ${loan.instalmentsPaid + 1}/${loan.instalments}`;
    const payment = {
      title: entity.name.slice(0, 100 - suffix.length) + suffix,
      amount,
      categoryId: entity.category.id,
      date: paidOn,
      accountId: from,
      note,
    };
    const next = shiftBillingDate(entity.nextDueDate, 1, entity.emiDay);
    const expenseId = await this.loans.advance(userId, id, entity.nextDueDate, next, payment);
    if (!expenseId) throw AppError.conflict(ALREADY_PAID);
    const expense = await this.expenses.findById(userId, expenseId);
    return { loan: await this.reload(userId, id), expense: toPublicExpense(expense!) };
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

  private nextDue(data: LoanData, paid: number) {
    return shiftBillingDate(data.firstEmiDate, paid, dayOfMonth(data.firstEmiDate));
  }

  private async find(userId: string, id: string): Promise<LoanEntity> {
    const loan = await this.loans.findById(userId, id);
    if (!loan) throw this.notFound();
    return loan;
  }

  private async reload(userId: string, id: string) {
    return toPublicLoan(await this.find(userId, id));
  }

  /**
   * The category must be a built-in or one of the user's own. A missing EMI is calculated; a given one must
   * repay the loan within the tenure (a rupee or so below the exact figure is fine: banks round).
   */
  private async toData(
    userId: string,
    { note, emi, instalmentsPaid, accountId, ...dto }: LoanDto,
    keptAccount?: string,
  ): Promise<LoanData> {
    if (!(await this.categories.findAccessible(userId, dto.categoryId))) {
      throw AppError.validation({ categoryId: ['Pick a category'] });
    }
    await checkAccountChoice(this.accounts, userId, accountId, 'accountId', [keptAccount]);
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
    return { ...dto, emi: chosen, accountId: accountId ?? null, note: note ?? null };
  }

  private notFound() {
    return AppError.notFound('Loan not found');
  }
}
