import { shiftBillingDate } from '../subscriptions/billing.js';
import { amortize } from '../loans/amortization.js';
import type { PublicLoan } from '../loans/loan.types.js';
import { kindOf, type AccountEntity, type BalanceEntry, type NetWorthPoint } from './account.types.js';

/**
 * Net worth on any day, from the balances entered (snapshots) and the loans being repaid:
 * - An account counts with its latest balance on or before that day; not before its first one, not from the
 *   day it was archived, and never when it is left out of net worth.
 * - A loan counts from a month before its first EMI, with what was still owed after the EMIs due by then
 *   (never more EMIs than are paid now): an estimate for past days, as the app knows when EMIs fell due,
 *   not when each was paid.
 */

const round = (n: number) => Math.round(n * 100) / 100;
const isoDate = (d: Date) => d.toISOString().slice(0, 10);

/** Last day of `date`'s month. */
export const monthEnd = (date: string) => shiftBillingDate(`${date.slice(0, 7)}-01`, 0, 31);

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
  loanOwed: (date: string) => number,
): NetWorthPoint {
  let assets = 0;
  let liabilities = 0;
  for (const account of accounts) {
    if (!account.includeInNetWorth) continue;
    if (account.archivedAt && isoDate(account.archivedAt) <= date) continue;
    // `balances` is newest first: the first on or before the day is the one that counts.
    const entry = balances.find((b) => b.accountId === account.id && b.asOf <= date);
    if (!entry) continue;
    if (kindOf(account.type) === 'liability') liabilities += entry.balance;
    else assets += entry.balance;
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
