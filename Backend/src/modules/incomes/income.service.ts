import { AppError } from '../../shared/errors/AppError.js';
import type { Paginated } from '../../shared/types/pagination.js';
import type { AccountRepository } from '../accounts/account.repository.js';
import { checkAccountChoice } from '../accounts/accountChoice.js';
import { addDays, daysInclusive } from '../analytics/dateRange.js';
import type { IncomeRepository } from './income.repository.js';
import type { IncomeDto } from './income.schemas.js';
import {
  toPublicIncome,
  type IncomeData,
  type IncomeFilters,
  type IncomeSummary,
  type ListIncomesParams,
  type PublicIncome,
} from './income.types.js';

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Income rules: money coming in (salary, interest, refunds…), optionally into an account. No HTTP, no Knex. */
export class IncomeService {
  constructor(
    private readonly incomes: IncomeRepository,
    private readonly accounts: Pick<AccountRepository, 'findById'>,
  ) {}

  async list(userId: string, params: ListIncomesParams): Promise<Paginated<PublicIncome>> {
    const page = await this.incomes.list(userId, params);
    return { ...page, items: page.items.map(toPublicIncome) };
  }

  async find(userId: string, id: string): Promise<PublicIncome> {
    const income = await this.incomes.findById(userId, id);
    if (!income) throw this.notFound();
    return toPublicIncome(income);
  }

  async create(userId: string, dto: IncomeDto): Promise<PublicIncome> {
    return toPublicIncome(await this.incomes.create(userId, await this.toData(userId, dto)));
  }

  async update(userId: string, id: string, dto: IncomeDto): Promise<PublicIncome> {
    const current = await this.incomes.findById(userId, id);
    if (!current) throw this.notFound();
    const updated = await this.incomes.update(userId, id, await this.toData(userId, dto, current.account?.id));
    if (!updated) throw this.notFound();
    return toPublicIncome(updated);
  }

  async delete(userId: string, id: string): Promise<void> {
    if (!(await this.incomes.delete(userId, id))) throw this.notFound();
  }

  /** Income from `from` to `to` (both included) by source, and the same number of days before, to compare. */
  async summary(
    userId: string,
    { from, to, ...filters }: IncomeFilters & { from: string; to: string },
  ): Promise<IncomeSummary> {
    const days = daysInclusive(from, to);
    const previousRange = { from: addDays(from, -days), to: addDays(from, -1) };
    const [bySource, previousBySource] = await Promise.all([
      this.incomes.bySource(userId, { ...filters, from, to }),
      this.incomes.bySource(userId, { ...filters, ...previousRange }),
    ]);
    const sum = (rows: { amount: number; count: number }[]) => ({
      amount: round2(rows.reduce((s, r) => s + r.amount, 0)),
      count: rows.reduce((s, r) => s + r.count, 0),
    });
    const total = sum(bySource);
    return {
      from,
      to,
      total,
      previous: { ...previousRange, ...sum(previousBySource) },
      bySource: bySource.map((s) => ({ ...s, share: total.amount > 0 ? s.amount / total.amount : 0 })),
    };
  }

  private async toData(userId: string, { note, accountId, ...dto }: IncomeDto, kept?: string): Promise<IncomeData> {
    await checkAccountChoice(this.accounts, userId, accountId, 'accountId', [kept]);
    return { ...dto, accountId: accountId ?? null, note: note ?? null };
  }

  private notFound() {
    return AppError.notFound('Income not found');
  }
}
