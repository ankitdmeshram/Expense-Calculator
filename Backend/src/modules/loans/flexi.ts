/**
 * Flexi loan arithmetic. A flexi loan has a sanctioned limit; you withdraw from it and repay into it whenever you
 * like, and interest is charged each day on what is used (the outstanding), at annual rate ÷ 365.
 *
 * Each month a due falls on the EMI day (as on a Bajaj Finance flexi repayment schedule):
 * - Interest: each day's closing outstanding since the previous due × rate ÷ the days in the due date's year
 *   (366 in a leap year), rounded to the rupee.
 * - Interest-only months (flexi hybrid): just that interest.
 * - After them: a fixed EMI, worked out on what is owed when they end over the dues left (worked out again from
 *   a withdrawal or repayment made after that); its principal = EMI − that month's interest. The last due clears
 *   whatever is left.
 * - The limit (the "dropline") stays at the sanctioned amount through the interest-only months; then each due's
 *   principal brings it down in proportion (principal × limit ÷ what was owed), and it is 0 after the last due.
 *
 * Keep in sync with Frontend/src/features/loans/utils/flexi.ts.
 */
import { shiftBillingDate } from '../subscriptions/billing.js';
import { emiFor } from './amortization.js';

export type MovementKind = 'opening' | 'withdrawal' | 'repayment' | 'principal';

/** What moves a flexi loan's outstanding. */
export interface LoanMovement {
  id: string;
  kind: MovementKind;
  amount: number;
  /** 'YYYY-MM-DD' */
  date: string;
  /** Withdrawals: the account the money went into; repayments: the one it came from. */
  accountId: string | null;
  /** 'principal' only: the due it was part of. */
  dueDate: string | null;
  note: string | null;
  createdAt: Date;
}

/** What the arithmetic needs of a movement. */
export type FlexiMove = Pick<LoanMovement, 'kind' | 'amount' | 'date'>;

export interface FlexiTerms {
  /** The sanctioned limit. */
  principal: number;
  annualRate: number;
  tenureMonths: number;
  interestOnlyMonths: number;
  firstEmiDate: string;
  emiDay: number;
}

const toPaise = (rupees: number) => Math.round(rupees * 100);
const toRupees = (paise: number) => paise / 100;
const DAY = 86_400_000;
const addDays = (date: string, days: number) =>
  new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10);

/** Raises the outstanding (+1) or lowers it (−1). */
export const movementSign = (kind: MovementKind) => (kind === 'opening' || kind === 'withdrawal' ? 1 : -1);

/** What is owed at the end of `date`. */
export function usedOn(movements: FlexiMove[], date: string): number {
  let paise = 0;
  for (const m of movements) if (m.date <= date) paise += movementSign(m.kind) * toPaise(m.amount);
  return toRupees(paise);
}

const round2 = (n: number) => toRupees(toPaise(n));
const isLeap = (year: number) => (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
const daysInYear = (date: string) => (isLeap(Number(date.slice(0, 4))) ? 366 : 365);

/** The EMI of the whole limit over the months after the interest-only ones: the most an EMI can be. */
export const flexiEmi = (t: Pick<FlexiTerms, 'principal' | 'annualRate' | 'tenureMonths' | 'interestOnlyMonths'>) =>
  emiFor(t.principal, t.annualRate, t.tenureMonths - t.interestOnlyMonths);

/** The date of due `k` (0-based). */
export const dueDateOf = (t: FlexiTerms, k: number) => shiftBillingDate(t.firstEmiDate, k, t.emiDay);

/** How many dues fall on or before `date`. */
export function duesBy(t: FlexiTerms, date: string): number {
  let k = 0;
  while (k < t.tenureMonths && dueDateOf(t, k) <= date) k++;
  return k;
}

/** The last interest-only due (with none: a month before the first due). EMIs are worked out from there. */
export const repayStart = (t: FlexiTerms) => dueDateOf(t, t.interestOnlyMonths - 1);

/**
 * Interest for due `k`: each day from the previous due up to the day before this one, on that day's closing
 * outstanding (movements after today count as not happening: an estimate until then).
 */
export function interestFor(t: FlexiTerms, movements: FlexiMove[], k: number): number {
  const due = dueDateOf(t, k);
  const perDay = t.annualRate / 100 / daysInYear(due);
  let paise = 0;
  for (let day = shiftBillingDate(due, -1, t.emiDay); day < due; day = addDays(day, 1)) {
    paise += toPaise(usedOn(movements, day)) * perDay;
  }
  return Math.round(paise / 100);
}

/**
 * The EMI of due `k` (0 in the interest-only months): what was owed when they ended (or after the latest
 * withdrawal or repayment since, before this due) spread over the dues left, rounded to the rupee.
 */
export function emiOf(t: FlexiTerms, movements: FlexiMove[], k: number): number {
  if (k < t.interestOnlyMonths) return 0;
  const due = dueDateOf(t, k);
  let from = repayStart(t);
  for (const m of movements) if (m.kind !== 'principal' && m.date > from && m.date < due) from = m.date;
  const owed = usedOn(movements, from);
  const left = t.tenureMonths - duesBy(t, from);
  return owed > 0 && left > 0 ? Math.round(emiFor(owed, t.annualRate, left)) : 0;
}

/** What due `k` asks for: its interest, and (after the interest-only months) the EMI's principal. */
export function dueOf(t: FlexiTerms, movements: FlexiMove[], k: number) {
  const interest = interestFor(t, movements, k);
  const owed = usedOn(movements, dueDateOf(t, k));
  const principal =
    k >= t.tenureMonths - 1
      ? Math.max(0, owed)
      : k < t.interestOnlyMonths
        ? 0
        : Math.min(Math.max(0, emiOf(t, movements, k) - interest), Math.max(0, owed));
  return { interest, principal: round2(principal), amount: round2(interest + principal), owed };
}

/**
 * The limit right after due `k`: the sanctioned amount until the interest-only months end, then brought down by
 * each due's principal in proportion to what was owed (a due paid: its recorded principal; one not paid yet: the
 * principal it asks for). 0 after the last due.
 */
export function limitAfter(t: FlexiTerms, movements: FlexiMove[], k: number): number {
  if (k >= t.tenureMonths - 1) return 0;
  let limit = t.principal;
  for (let j = Math.max(0, t.interestOnlyMonths); j <= k; j++) {
    const due = dueDateOf(t, j);
    const paid = movements.find((m) => m.kind === 'principal' && m.date === due);
    const principal = paid ? paid.amount : dueOf(t, movements, j).principal;
    const before = usedOn(movements, due) + (paid ? paid.amount : 0);
    if (before > 0 && principal > 0) limit -= Math.round((principal * limit) / before);
  }
  return Math.max(0, limit);
}

/** The limit on `date`: after the latest due by then (before the first one: the sanctioned amount). */
export function limitOn(t: FlexiTerms, movements: FlexiMove[], date: string): number {
  const k = duesBy(t, date);
  return k === 0 ? t.principal : limitAfter(t, movements, k - 1);
}
