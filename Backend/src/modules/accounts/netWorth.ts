import { shiftBillingDate } from '../subscriptions/billing.js';
import { amortize } from '../loans/amortization.js';
import type { PublicLoan } from '../loans/loan.types.js';
import {
  kindOf,
  type AccountEntity,
  type ActivityItem,
  type FlowItem,
  type TimedFlowItem,
  type AccountType,
  type BalanceEntry,
  type Flow,
  type Movements,
  type NetWorthPoint,
} from './account.types.js';

/**
 * Balances and net worth on any day. The balances the user enters are the anchor (end of that day); what moved
 * after one (expenses paid from the account, income, transfers) fills in until the next:
 *   balance on D = latest balance entered on or before D + money in − money out after it, up to D
 * Money dated the day of a balance counts as before it when it was recorded before the balance was entered
 * (the balance already includes it), and after it when recorded later.
 * (for a liability, what is owed: spending on it adds, money paid into it takes away).
 * - An account counts in net worth from its first balance; not from the day it was archived, and never when it
 *   is left out of net worth.
 * - A loan counts from a month before its first EMI, with what was still owed after the EMIs due by then
 *   (never more EMIs than are paid now): an estimate for past days, as the app knows when EMIs fell due,
 *   not when each was paid.
 */

const round = (n: number) => Math.round(n * 100) / 100;
const isoDate = (d: Date) => d.toISOString().slice(0, 10);

/** +1 for what you own, −1 for what you owe (money coming in reduces what is owed). */
const direction = (type: AccountType) => (kindOf(type) === 'liability' ? -1 : 1);

const untimed = ({ at: _at, ...item }: TimedFlowItem): FlowItem => item;

/** Whether money dated `date`, recorded at `at`, moved after `entry` (on its day: recorded after it was entered). */
const isAfter = (date: string, at: Date, entry: BalanceEntry) =>
  date > entry.asOf || (date === entry.asOf && !!entry.enteredAt && at.getTime() > entry.enteredAt.getTime());

/**
 * An account's activity, newest first: its movements (`items`, newest first) and the balances entered (newest
 * first), each with the balance right after it. Worked out oldest first: a balance entered resets the running
 * balance (after the movements of its day recorded before it was entered) and shows how far it was from it.
 */
export function timeline(type: AccountType, items: TimedFlowItem[], balances: BalanceEntry[]): ActivityItem[] {
  const sign = direction(type);
  const events: ActivityItem[] = [];
  let flowIndex = items.length - 1;
  let balanceIndex = balances.length - 1;
  let running: number | null = null;
  while (flowIndex >= 0 || balanceIndex >= 0) {
    const flow = items[flowIndex];
    const entry = balances[balanceIndex];
    if (flow && (!entry || !isAfter(flow.date, flow.at, entry))) {
      const item = untimed(flow);
      const moneyIn = item.kind === 'income' || item.kind === 'transfer_in' || item.kind === 'loan_withdrawal';
      const delta = moneyIn ? item.amount : -item.amount;
      running = running === null ? null : round(running + sign * delta);
      events.push({ ...item, balanceAfter: running });
      flowIndex--;
    } else if (entry) {
      events.push({
        kind: 'balance',
        id: entry.asOf,
        date: entry.asOf,
        title: 'Balance entered',
        amount: entry.balance,
        detail: entry.note,
        balanceAfter: entry.balance,
        unrecorded: running === null ? null : round(entry.balance - running),
      });
      running = entry.balance;
      balanceIndex--;
    }
  }
  return events.reverse();
}

/** Last day of `date`'s month. */
export const monthEnd = (date: string) => shiftBillingDate(`${date.slice(0, 7)}-01`, 0, 31);

/**
 * What moved in `entry`'s account after it was entered, up to the end of `upTo` ('YYYY-MM-DD'); with `until`,
 * only what was recorded by then on `upTo` itself.
 */
export function movements(entry: BalanceEntry, flows: Flow[], upTo: string, until?: Date): Movements {
  let moneyIn = 0;
  let moneyOut = 0;
  let count = 0;
  for (const f of flows) {
    if (f.accountId !== entry.accountId || !isAfter(f.date, f.at, entry) || f.date > upTo) continue;
    if (until && f.date === upTo && f.at.getTime() > until.getTime()) continue;
    if (f.delta >= 0) moneyIn += f.delta;
    else moneyOut -= f.delta;
    count++;
  }
  return { moneyIn: round(moneyIn), moneyOut: round(moneyOut), count };
}

/** `entry`'s balance carried forward to the end of `date` (see `movements` for `until`) with what moved after it. */
function carried(type: AccountType, entry: BalanceEntry, flows: Flow[], date: string, until?: Date): number {
  const { moneyIn, moneyOut } = movements(entry, flows, date, until);
  return round(entry.balance + direction(type) * (moneyIn - moneyOut));
}

/**
 * The account's balance at the end of `date`; null before its first balance. `balances`: newest first.
 * `before`: carry the balance entered before that day, ignoring one entered on it (what the app expected);
 * `until`: count only what was recorded by then on `date` (what was expected when a balance was entered).
 */
export function balanceOn(
  account: Pick<AccountEntity, 'id' | 'type'>,
  date: string,
  balances: BalanceEntry[],
  flows: Flow[],
  before = false,
  until?: Date,
): number | null {
  const entry = balances.find((b) => b.accountId === account.id && (before ? b.asOf < date : b.asOf <= date));
  return entry ? carried(account.type, entry, flows, date, until) : null;
}

/** What was owed on a loan at the end of `date`. */
export function loanOwedOn(loan: PublicLoan, date: string): number {
  if (date < shiftBillingDate(loan.firstEmiDate, -1, loan.emiDay)) return 0;
  const schedule = amortize(loan.amountLent, loan.annualRate, loan.tenureMonths, loan.emi);
  let due = 0;
  while (due < schedule.length && shiftBillingDate(loan.firstEmiDate, due, loan.emiDay) <= date) due++;
  const paid = Math.min(due, loan.instalmentsPaid);
  return paid ? schedule[paid - 1]!.balance : loan.amountLent;
}

export function netWorthOn(
  date: string,
  accounts: AccountEntity[],
  balances: BalanceEntry[],
  flows: Flow[],
  loanOwed: (date: string) => number,
): NetWorthPoint {
  let assets = 0;
  let liabilities = 0;
  for (const account of accounts) {
    if (!account.includeInNetWorth) continue;
    if (account.archivedAt && isoDate(account.archivedAt) <= date) continue;
    const balance = balanceOn(account, date, balances, flows);
    if (balance === null) continue;
    if (kindOf(account.type) === 'liability') liabilities += balance;
    else assets += balance;
  }
  liabilities += loanOwed(date);
  return { date, assets: round(assets), liabilities: round(liabilities), netWorth: round(assets - liabilities) };
}

/** Month ends of the `months` months up to today's (the last point is today itself), from the first balance on. */
export function historyDates(today: string, months: number, firstBalance: string | null): string[] {
  const dates: string[] = [];
  for (let back = months - 1; back >= 1; back--) {
    const end = monthEnd(shiftBillingDate(`${today.slice(0, 7)}-01`, -back, 1));
    if (firstBalance && end >= monthEnd(firstBalance)) dates.push(end);
  }
  dates.push(today);
  return dates;
}
