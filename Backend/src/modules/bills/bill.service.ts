import { AppError } from "../../shared/errors/AppError.js";
import type { AccountRepository } from "../accounts/account.repository.js";
import {
  checkAccountChoice,
  resolvePayFrom,
} from "../accounts/accountChoice.js";
import type { CategoryRepository } from "../categories/category.repository.js";
import type { ExpenseRepository } from "../expenses/expense.repository.js";
import {
  toPublicExpense,
  type PublicExpense,
} from "../expenses/expense.types.js";
import { dayOfMonth, shiftBillingDate } from "../subscriptions/billing.js";
import type { BillRepository } from "./bill.repository.js";
import type { BillDto, BillPayDto, BillStatusDto } from "./bill.schemas.js";
import {
  toPublicBill,
  type BillData,
  type BillEntity,
  type PublicBill,
} from "./bill.types.js";

const ALREADY_HANDLED =
  "This bill was just paid or skipped (maybe on another device). Reload and try again.";

/** Bill rules. Knows nothing about HTTP or Knex. */
export class BillService {
  constructor(
    private readonly bills: BillRepository,
    private readonly categories: Pick<CategoryRepository, "findAccessible">,
    private readonly expenses: Pick<ExpenseRepository, "findById">,
    private readonly accounts: Pick<AccountRepository, "findById">,
  ) {}

  async list(userId: string): Promise<PublicBill[]> {
    return (await this.bills.list(userId)).map(toPublicBill);
  }

  /** The next bill sets the due day; it is also where "undo" history starts. */
  async create(userId: string, dto: BillDto): Promise<PublicBill> {
    const data = await this.toData(userId, dto);
    const schedule = {
      billingDay: dayOfMonth(data.nextDueDate),
      startDate: data.nextDueDate,
    };
    return toPublicBill(await this.bills.create(userId, data, schedule));
  }

  /**
   * Replaces every field. Moving the next bill or changing how often it is due restarts the schedule there
   * (new due day, and "undo" won't step back past it, onto dates from the old schedule).
   */
  async update(userId: string, id: string, dto: BillDto): Promise<PublicBill> {
    const current = await this.find(userId, id);
    const data = await this.toData(userId, dto, current.account?.id);
    const rescheduled =
      data.nextDueDate !== current.nextDueDate ||
      data.intervalMonths !== current.intervalMonths;
    const schedule = rescheduled
      ? {
          billingDay: dayOfMonth(data.nextDueDate),
          startDate: data.nextDueDate,
        }
      : { billingDay: current.billingDay, startDate: current.startDate };
    const updated = await this.bills.update(userId, id, data, schedule);
    if (!updated) throw this.notFound();
    return toPublicBill(updated);
  }

  /** Paused and stopped bills keep their history but have nothing to pay. */
  async setStatus(
    userId: string,
    id: string,
    { status }: BillStatusDto,
  ): Promise<PublicBill> {
    const updated = await this.bills.setStatus(userId, id, status);
    if (!updated) throw this.notFound();
    return toPublicBill(updated);
  }

  /** Expenses already paid for it stay (they were real spending); they just lose the link. */
  async delete(userId: string, id: string): Promise<void> {
    if (!(await this.bills.delete(userId, id))) throw this.notFound();
  }

  /**
   * Records an expense of what this bill came to and moves on to the next one. It is paid from `accountId`, or the
   * bill's own account (if still open) when that is left out.
   */
  async pay(
    userId: string,
    id: string,
    { amount, paidOn, note, accountId }: BillPayDto,
  ): Promise<{ bill: PublicBill; expense: PublicExpense }> {
    const b = await this.findActive(userId, id);
    const from = await resolvePayFrom(
      this.accounts,
      userId,
      accountId,
      b.account?.id,
    );
    const payment = {
      title: b.name,
      amount,
      categoryId: b.category.id,
      date: paidOn,
      accountId: from,
      note,
    };
    const result = await this.bills.advance(
      userId,
      id,
      b.nextDueDate,
      this.nextBill(b),
      payment,
    );
    if (!result) throw AppError.conflict(ALREADY_HANDLED);
    const expense = await this.expenses.findById(userId, result.expenseId!);
    return {
      bill: await this.reload(userId, id),
      expense: toPublicExpense(expense!),
    };
  }

  /** Moves on to the next bill without recording anything (nothing was due, paid elsewhere, …). */
  async skip(userId: string, id: string): Promise<PublicBill> {
    const b = await this.findActive(userId, id);
    if (
      !(await this.bills.advance(userId, id, b.nextDueDate, this.nextBill(b)))
    ) {
      throw AppError.conflict(ALREADY_HANDLED);
    }
    return this.reload(userId, id);
  }

  /** Steps back one bill: undoes the last "Mark paid" (deleting its expense) or "Skip". */
  async undo(
    userId: string,
    id: string,
  ): Promise<{ bill: PublicBill; removedExpense: boolean }> {
    const b = await this.find(userId, id);
    const previous = shiftBillingDate(
      b.nextDueDate,
      -b.intervalMonths,
      b.billingDay,
    );
    if (previous < b.startDate) throw AppError.conflict("Nothing to undo");
    const result = await this.bills.rewind(userId, id, b.nextDueDate, previous);
    if (!result) throw AppError.conflict(ALREADY_HANDLED);
    return {
      bill: await this.reload(userId, id),
      removedExpense: result.removedExpense,
    };
  }

  private nextBill(b: BillEntity) {
    return shiftBillingDate(b.nextDueDate, b.intervalMonths, b.billingDay);
  }

  private async find(userId: string, id: string): Promise<BillEntity> {
    const b = await this.bills.findById(userId, id);
    if (!b) throw this.notFound();
    return b;
  }

  private async findActive(userId: string, id: string): Promise<BillEntity> {
    const b = await this.find(userId, id);
    if (b.status !== "active")
      throw AppError.conflict(`This bill is ${b.status}. Resume it first.`);
    return b;
  }

  private async reload(userId: string, id: string) {
    return toPublicBill(await this.find(userId, id));
  }

  /** The category must be a built-in or one of the user's own; the account one of the user's open ones. */
  private async toData(
    userId: string,
    { note, accountId, ...dto }: BillDto,
    keptAccount?: string,
  ): Promise<BillData> {
    if (!(await this.categories.findAccessible(userId, dto.categoryId))) {
      throw AppError.validation({ categoryId: ["Pick a category"] });
    }
    await checkAccountChoice(this.accounts, userId, accountId, "accountId", [
      keptAccount,
    ]);
    return { ...dto, accountId: accountId ?? null, note: note ?? null };
  }

  private notFound() {
    return AppError.notFound("Bill not found");
  }
}
