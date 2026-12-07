import { AppError } from '../../shared/errors/AppError.js';
import type { AccountRepository } from '../accounts/account.repository.js';
import { checkAccountChoice, resolvePayFrom } from '../accounts/accountChoice.js';
import type { CategoryRepository } from '../categories/category.repository.js';
import type { ExpenseRepository } from '../expenses/expense.repository.js';
import { toPublicExpense, type PublicExpense } from '../expenses/expense.types.js';
import { dayOfMonth, shiftBillingDate } from './billing.js';
import type { SubscriptionRepository } from './subscription.repository.js';
import type { PayDto, StatusDto, SubscriptionDto } from './subscription.schemas.js';
import {
  toPublicSubscription,
  type PublicSubscription,
  type SubscriptionData,
  type SubscriptionEntity,
} from './subscription.types.js';

const ALREADY_HANDLED = 'This bill was just paid or skipped (maybe on another device). Reload and try again.';

/** Subscription rules. Knows nothing about HTTP or Knex. */
export class SubscriptionService {
  constructor(
    private readonly subscriptions: SubscriptionRepository,
    private readonly categories: Pick<CategoryRepository, 'findAccessible'>,
    private readonly expenses: Pick<ExpenseRepository, 'findById'>,
    private readonly accounts: Pick<AccountRepository, 'findById'>,
  ) {}

  async list(userId: string): Promise<PublicSubscription[]> {
    return (await this.subscriptions.list(userId)).map(toPublicSubscription);
  }

  /** The next bill sets the billing day; it is also where "undo" history starts. */
  async create(userId: string, dto: SubscriptionDto): Promise<PublicSubscription> {
    const data = await this.toData(userId, dto);
    const schedule = { billingDay: dayOfMonth(data.nextDueDate), startDate: data.nextDueDate };
    return toPublicSubscription(await this.subscriptions.create(userId, data, schedule));
  }

  /**
   * Replaces every field. Moving the next bill or changing how often it bills restarts the schedule
   * there (new billing day, and "undo" won't step back past it, onto dates from the old schedule).
   */
  async update(userId: string, id: string, dto: SubscriptionDto): Promise<PublicSubscription> {
    const current = await this.find(userId, id);
    const data = await this.toData(userId, dto, current.account?.id);
    const rescheduled = data.nextDueDate !== current.nextDueDate || data.intervalMonths !== current.intervalMonths;
    const schedule = rescheduled
      ? { billingDay: dayOfMonth(data.nextDueDate), startDate: data.nextDueDate }
      : { billingDay: current.billingDay, startDate: current.startDate };
    const updated = await this.subscriptions.update(userId, id, data, schedule);
    if (!updated) throw this.notFound();
    return toPublicSubscription(updated);
  }

  /** Paused and cancelled subscriptions keep their history but have no bills to pay. */
  async setStatus(userId: string, id: string, { status }: StatusDto): Promise<PublicSubscription> {
    const updated = await this.subscriptions.setStatus(userId, id, status);
    if (!updated) throw this.notFound();
    return toPublicSubscription(updated);
  }

  /** Expenses already paid for it stay (they were real spending); they just lose the link. */
  async delete(userId: string, id: string): Promise<void> {
    if (!(await this.subscriptions.delete(userId, id))) throw this.notFound();
  }

  /**
   * Records an expense for the next bill and moves on to the one after. It is paid from `accountId`, or the
   * subscription's own account (if still open) when that is left out.
   */
  async pay(
    userId: string,
    id: string,
    { amount, paidOn, note, accountId }: PayDto,
  ): Promise<{ subscription: PublicSubscription; expense: PublicExpense }> {
    const s = await this.findActive(userId, id);
    const from = await resolvePayFrom(this.accounts, userId, accountId, s.account?.id);
    const payment = { title: s.name, amount, categoryId: s.category.id, date: paidOn, accountId: from, note };
    const result = await this.subscriptions.advance(userId, id, s.nextDueDate, this.nextBill(s), payment);
    if (!result) throw AppError.conflict(ALREADY_HANDLED);
    const expense = await this.expenses.findById(userId, result.expenseId!);
    return { subscription: await this.reload(userId, id), expense: toPublicExpense(expense!) };
  }

  /** Moves on to the following bill without recording anything (a free month, paid elsewhere, …). */
  async skip(userId: string, id: string): Promise<PublicSubscription> {
    const s = await this.findActive(userId, id);
    if (!(await this.subscriptions.advance(userId, id, s.nextDueDate, this.nextBill(s)))) {
      throw AppError.conflict(ALREADY_HANDLED);
    }
    return this.reload(userId, id);
  }

  /** Steps back one bill: undoes the last "Mark paid" (deleting its expense) or "Skip". */
  async undo(userId: string, id: string): Promise<{ subscription: PublicSubscription; removedExpense: boolean }> {
    const s = await this.find(userId, id);
    const previous = shiftBillingDate(s.nextDueDate, -s.intervalMonths, s.billingDay);
    if (previous < s.startDate) throw AppError.conflict('Nothing to undo');
    const result = await this.subscriptions.rewind(userId, id, s.nextDueDate, previous);
    if (!result) throw AppError.conflict(ALREADY_HANDLED);
    return { subscription: await this.reload(userId, id), removedExpense: result.removedExpense };
  }

  private nextBill(s: SubscriptionEntity) {
    return shiftBillingDate(s.nextDueDate, s.intervalMonths, s.billingDay);
  }

  private async find(userId: string, id: string): Promise<SubscriptionEntity> {
    const s = await this.subscriptions.findById(userId, id);
    if (!s) throw this.notFound();
    return s;
  }

  private async findActive(userId: string, id: string): Promise<SubscriptionEntity> {
    const s = await this.find(userId, id);
    if (s.status !== 'active') throw AppError.conflict(`This subscription is ${s.status}. Resume it first.`);
    return s;
  }

  private async reload(userId: string, id: string) {
    return toPublicSubscription(await this.find(userId, id));
  }

  /** The category must be a built-in or one of the user's own; the account one of the user's open ones. */
  private async toData(
    userId: string,
    { note, accountId, ...dto }: SubscriptionDto,
    keptAccount?: string,
  ): Promise<SubscriptionData> {
    if (!(await this.categories.findAccessible(userId, dto.categoryId))) {
      throw AppError.validation({ categoryId: ['Pick a category'] });
    }
    await checkAccountChoice(this.accounts, userId, accountId, 'accountId', [keptAccount]);
    return { ...dto, accountId: accountId ?? null, note: note ?? null };
  }

  private notFound() {
    return AppError.notFound('Subscription not found');
  }
}
