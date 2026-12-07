/**
 * A flexi loan's repayment schedule, laid out like the lender's RPS: every due with what was owed going in, its
 * interest and principal, what is owed after it, and the limit (dropline) after it. Dues already paid use the
 * principal recorded for them; the rest are projected as if nothing more is withdrawn or repaid.
 */
import { dueDateOf, dueOf, usedOn, type FlexiMove, type FlexiTerms } from './flexi';

export interface FlexiScheduleRow {
  number: number;
  date: string;
  /** Owed at the start of the due's period. */
  opening: number;
  interest: number;
  principal: number;
  /** interest + principal. */
  amount: number;
  /** Owed after the due. */
  closing: number;
  /** The limit after the due. */
  limit: number;
  /** Before tracking started: paid outside the app, so no figures. */
  earlier: boolean;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function flexiSchedule(t: FlexiTerms, movements: FlexiMove[], paid: number): FlexiScheduleRow[] {
  const moves = [...movements];
  const opening = movements.find((m) => m.kind === 'opening');
  const rows: FlexiScheduleRow[] = [];
  let limit = t.principal;
  for (let k = 0; k < t.tenureMonths; k++) {
    const date = dueDateOf(t, k);
    if (opening && date <= opening.date) {
      rows.push({
        number: k + 1,
        date,
        opening: 0,
        interest: 0,
        principal: 0,
        amount: 0,
        closing: 0,
        limit,
        earlier: true,
      });
      continue;
    }
    const recorded = k < paid ? movements.find((m) => m.kind === 'principal' && m.date === date) : undefined;
    let interest: number;
    let principal: number;
    if (k < paid) {
      ({ interest } = dueOf(t, moves, k));
      principal = recorded?.amount ?? 0;
    } else {
      ({ interest, principal } = dueOf(t, moves, k));
      if (principal > 0) moves.push({ kind: 'principal', amount: principal, date });
    }
    const closing = usedOn(moves, date);
    const before = closing + principal;
    if (k >= t.tenureMonths - 1) limit = 0;
    else if (k >= t.interestOnlyMonths && before > 0 && principal > 0) {
      limit = Math.max(0, limit - Math.round((principal * limit) / before));
    }
    rows.push({
      number: k + 1,
      date,
      opening: usedOn(moves, dueDateOf(t, k - 1)),
      interest,
      principal,
      amount: round2(interest + principal),
      closing,
      limit,
      earlier: false,
    });
  }
  return rows;
}
