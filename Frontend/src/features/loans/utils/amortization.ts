/**
 * Fixed-rate EMI arithmetic, the way banks do it: each month's interest is charged on the balance at the
 * monthly rate (annual ÷ 12) and rounded to the paisa; the EMI pays that interest and the rest reduces the
 * balance; the last EMI is whatever clears the balance (so it may be a little more or less than the others).
 * Money is worked in paise (integers) so rounding never drifts.
 *
 * Same as Backend/src/modules/loans/amortization.ts (keep them in sync): used for the schedule and the form preview.
 */

export interface Instalment {
  /** 1-based. */
  number: number;
  payment: number;
  principal: number;
  interest: number;
  /** Left to repay after this EMI. */
  balance: number;
}

const toPaise = (rupees: number) => Math.round(rupees * 100);
const toRupees = (paise: number) => paise / 100;

/** The EMI that repays `principal` over `months` at `annualRate` % a year, rounded to the paisa. */
export function emiFor(principal: number, annualRate: number, months: number): number {
  const r = annualRate / 1200;
  if (r === 0) return Math.ceil(toPaise(principal) / months) / 100;
  const factor = (1 + r) ** months;
  return Math.round((toPaise(principal) * r * factor) / (factor - 1)) / 100;
}

/**
 * Every EMI until the balance is cleared, at most `months` of them (the last one takes whatever is left,
 * so with an EMI that is too low it is larger than the rest). A higher EMI repays the loan sooner.
 */
export function amortize(principal: number, annualRate: number, months: number, emi: number): Instalment[] {
  const r = annualRate / 1200;
  const emiPaise = toPaise(emi);
  let balance = toPaise(principal);
  const rows: Instalment[] = [];
  for (let n = 1; n <= months && balance > 0; n++) {
    const interest = Math.round(balance * r);
    const last = n === months || balance + interest <= emiPaise;
    const payment = last ? balance + interest : emiPaise;
    balance -= payment - interest;
    rows.push({
      number: n,
      payment: toRupees(payment),
      principal: toRupees(payment - interest),
      interest: toRupees(interest),
      balance: toRupees(balance),
    });
  }
  return rows;
}

/** Where a loan stands after `paid` EMIs of its schedule. */
export function standing(schedule: Instalment[], paid: number) {
  const done = schedule.slice(0, paid);
  const sum = (rows: Instalment[], key: 'principal' | 'interest') =>
    toRupees(rows.reduce((total, row) => total + toPaise(row[key]), 0));
  const totalInterest = sum(schedule, 'interest');
  const principal = schedule.length ? toRupees(toPaise(schedule[0]!.balance) + toPaise(schedule[0]!.principal)) : 0;
  return {
    outstanding: paid ? schedule[paid - 1]!.balance : principal,
    principalPaid: sum(done, 'principal'),
    interestPaid: sum(done, 'interest'),
    totalInterest,
    totalPayable: toRupees(toPaise(principal) + toPaise(totalInterest)),
  };
}
