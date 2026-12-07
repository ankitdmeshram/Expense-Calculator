import { isDuplicateKeyError } from '../../db/errors.js';
import { AppError } from '../../shared/errors/AppError.js';
import { usedOn } from '../loans/flexi.js';
import type { LoanRepository } from '../loans/loan.repository.js';
import { toPublicLoan } from '../loans/loan.service.js';
import type { AccountRepository } from './account.repository.js';
import type { AccountCreateDto, AccountDto, BalancesDto } from './account.schemas.js';
import {
  ACCOUNT_TYPES,
  kindOf,
  MAX_ACCOUNTS,
  type AccountEntity,
  type ActivityItem,
  type BalanceEntry,
  type BalanceWithExpected,
  type Flow,
  type NetWorthSummary,
  type PublicAccount,
} from './account.types.js';
import { balanceOn, historyDates, loanOwedOn, movements, netWorthOn, timeline } from './netWorth.js';

const round = (n: number) => Math.round(n * 100) / 100;
const serverToday = () => new Date().toISOString().slice(0, 10);
/** The user's today can be a day ahead of the server's (time zones): allow balances up to then. */
const latestAllowed = () => new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);

/**
 * The account plus its latest two balances and its balance today (`balances`: its own, newest first; `flows`:
 * the user's money movements).
 */
function toPublicAccount(
  { userId: _userId, ...account }: AccountEntity,
  balances: BalanceEntry[],
  flows: Flow[],
  today: string,
): PublicAccount {
  const [latest, previous] = balances;
  return {
    ...account,
    kind: kindOf(account.type),
    balance: latest?.balance ?? null,
    balanceDate: latest?.asOf ?? null,
    previousBalance: previous?.balance ?? null,
    previousDate: previous?.asOf ?? null,
    entries: balances.length,
    liveBalance: balanceOn(account, today, balances, flows),
    since: latest ? movements(latest, flows, today) : { moneyIn: 0, moneyOut: 0, count: 0 },
  };
}

/** Open accounts first, assets before liabilities, in the order of the type list, then by name; archived last. */
const order = (a: PublicAccount, b: PublicAccount) =>
  Number(!!a.archivedAt) - Number(!!b.archivedAt) ||
  ACCOUNT_TYPES.indexOf(a.type) - ACCOUNT_TYPES.indexOf(b.type) ||
  a.name.localeCompare(b.name);

/** Account and net worth rules. Knows nothing about HTTP or Knex. */
export class AccountService {
  constructor(
    private readonly accounts: AccountRepository,
    private readonly loans: Pick<LoanRepository, 'list'>,
  ) {}

  async list(userId: string, today = serverToday()): Promise<PublicAccount[]> {
    const [accounts, balances, flows] = await Promise.all([
      this.accounts.list(userId),
      this.accounts.balances(userId),
      this.accounts.flows(userId),
    ]);
    return accounts
      .map((a) =>
        toPublicAccount(
          a,
          balances.filter((b) => b.accountId === a.id),
          flows,
          today,
        ),
      )
      .sort(order);
  }

  async create(userId: string, { balance, balanceDate, ...dto }: AccountCreateDto): Promise<PublicAccount> {
    if ((await this.accounts.count(userId)) >= MAX_ACCOUNTS) {
      throw AppError.conflict(`You can have at most ${MAX_ACCOUNTS} accounts. Delete ones you no longer need.`);
    }
    this.checkDate(balanceDate, 'balanceDate');
    const account = await this.withDuplicateCheck(dto.name, () =>
      this.accounts.create(userId, dto, { asOf: balanceDate, balance, note: null }),
    );
    return this.publicOf(userId, account);
  }

  async update(userId: string, id: string, dto: AccountDto): Promise<PublicAccount> {
    const account = await this.withDuplicateCheck(dto.name, () => this.accounts.update(userId, id, dto));
    if (!account) throw this.notFound();
    return this.publicOf(userId, account);
  }

  /** Closed: it keeps its history, and stops counting from today. */
  async archive(userId: string, id: string): Promise<PublicAccount> {
    return this.setArchived(userId, id, new Date());
  }

  async restore(userId: string, id: string): Promise<PublicAccount> {
    return this.setArchived(userId, id, null);
  }

  /** The account and every balance entered for it. */
  async delete(userId: string, id: string): Promise<void> {
    if (!(await this.accounts.delete(userId, id))) throw this.notFound();
  }

  /**
   * Every balance entered for one account, newest first, each with what the app expected when it was entered:
   * the balance before it plus what was recorded in between (the difference was not recorded).
   */
  async balances(userId: string, id: string): Promise<BalanceWithExpected[]> {
    const account = await this.find(userId, id);
    const [balances, flows] = await Promise.all([this.accounts.balances(userId, id), this.accounts.flows(userId)]);
    return balances.map(({ enteredAt, ...entry }) => ({
      ...entry,
      expected: balanceOn(account, entry.asOf, balances, flows, true, enteredAt),
    }));
  }

  /**
   * What each open account should hold at the end of `asOf`, from the balance entered before that day and what
   * moved since (null: no balance before it). The "Update balances" form compares what is entered with it.
   */
  async expected(userId: string, asOf: string): Promise<Record<string, number | null>> {
    const [accounts, balances, flows] = await Promise.all([
      this.accounts.list(userId),
      this.accounts.balances(userId),
      this.accounts.flows(userId),
    ]);
    return Object.fromEntries(
      accounts.filter((a) => !a.archivedAt).map((a) => [a.id, balanceOn(a, asOf, balances, flows, true)]),
    );
  }

  /**
   * The account's latest `limit` lines, newest first: expenses paid from it, income into it, transfers, and the
   * balances entered, each with the balance after it.
   */
  async activity(userId: string, id: string, limit: number): Promise<ActivityItem[]> {
    const account = await this.find(userId, id);
    const [items, balances] = await Promise.all([
      this.accounts.movementsOf(userId, id),
      this.accounts.balances(userId, id),
    ]);
    return timeline(account.type, items, balances).slice(0, limit);
  }

  /**
   * Enters balances on one day (a balance already entered that day for the account is replaced). Only the
   * user's open accounts. Returns every account, updated.
   */
  async saveBalances(userId: string, { asOf, entries }: BalancesDto): Promise<PublicAccount[]> {
    this.checkDate(asOf, 'asOf');
    const open = new Set((await this.accounts.list(userId)).filter((a) => !a.archivedAt).map((a) => a.id));
    if (entries.some((e) => !open.has(e.accountId))) {
      throw AppError.validation({ entries: ['An account was deleted or archived. Reload and try again.'] });
    }
    await this.accounts.saveBalances(entries.map((e) => ({ ...e, asOf, note: e.note ?? null })));
    return this.list(userId);
  }

  /** An account keeps at least one balance (delete the account instead). */
  async deleteBalance(userId: string, id: string, date: string): Promise<PublicAccount> {
    const account = await this.find(userId, id);
    const balances = await this.accounts.balances(userId, id);
    if (!balances.some((b) => b.asOf === date)) throw AppError.notFound('No balance on that day');
    if (balances.length === 1) {
      throw AppError.conflict('This is its only balance. Enter another one first, or delete the account.');
    }
    await this.accounts.deleteBalance(userId, id, date);
    return this.publicOf(userId, account);
  }

  /** Net worth today and at the end of each of the last `months` months (from the first balance on). */
  async netWorth(userId: string, months: number, today = serverToday()): Promise<NetWorthSummary> {
    const [accounts, balances, flows, loanEntities] = await Promise.all([
      this.accounts.list(userId),
      this.accounts.balances(userId),
      this.accounts.flows(userId),
      this.loans.list(userId),
    ]);
    const loans = loanEntities.map((entity) => ({ entity, loan: toPublicLoan(entity, today) }));
    // Today: what each loan says is owed now. Earlier days: a flexi loan's from its movements (exact), an EMI
    // loan's from its schedule.
    const owedOn = ({ entity, loan }: (typeof loans)[number], date: string) => {
      if (entity.kind === 'flexi') return date === today ? loan.outstanding : usedOn(entity.movements, date);
      return date === today ? (loan.completed ? 0 : loan.outstanding) : loanOwedOn(loan, date);
    };
    const loanOwed = (date: string) => round(loans.reduce((sum, l) => sum + owedOn(l, date), 0));
    const counted = new Set(accounts.filter((a) => a.includeInNetWorth).map((a) => a.id));
    const first = balances.filter((b) => counted.has(b.accountId)).at(-1)?.asOf ?? null;
    const history = historyDates(today, months, first).map((date) =>
      netWorthOn(date, accounts, balances, flows, loanOwed),
    );
    return { ...history.at(-1)!, loans: loanOwed(today), history };
  }

  private async setArchived(userId: string, id: string, at: Date | null) {
    if (!(await this.accounts.setArchived(userId, id, at))) throw this.notFound();
    return this.publicOf(userId, (await this.accounts.findById(userId, id))!);
  }

  private async publicOf(userId: string, account: AccountEntity) {
    const [balances, flows] = await Promise.all([
      this.accounts.balances(userId, account.id),
      this.accounts.flows(userId),
    ]);
    return toPublicAccount(account, balances, flows, serverToday());
  }

  private async find(userId: string, id: string) {
    const account = await this.accounts.findById(userId, id);
    if (!account) throw this.notFound();
    return account;
  }

  private checkDate(date: string, field: string) {
    if (date > latestAllowed()) throw AppError.validation({ [field]: ['Can’t be in the future'] });
  }

  /** The unique index on (user, name) catches a name already in use. */
  private async withDuplicateCheck<T>(name: string, write: () => Promise<T>): Promise<T> {
    try {
      return await write();
    } catch (error) {
      if (isDuplicateKeyError(error)) throw AppError.conflict(`You already have an account called “${name}”`);
      throw error;
    }
  }

  private notFound() {
    return AppError.notFound('Account not found');
  }
}
