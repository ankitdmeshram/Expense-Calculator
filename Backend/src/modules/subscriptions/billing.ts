/**
 * Billing dates on 'YYYY-MM-DD' strings (calendar dates, no time zone).
 * A subscription bills on its `billingDay`; in a shorter month it bills on the last day instead,
 * and returns to `billingDay` the month after (31 Jan → 28 Feb → 31 Mar, not → 28 Mar).
 */
const daysInMonth = (year: number, month1: number) => new Date(Date.UTC(year, month1, 0)).getUTCDate();

/** The billing date `months` months after (or, negative, before) `date`'s month. */
export function shiftBillingDate(date: string, months: number, billingDay: number): string {
  const [y, m] = date.split('-').map(Number) as [number, number];
  const index = y * 12 + (m - 1) + months;
  const year = Math.floor(index / 12);
  const month1 = (index % 12) + 1;
  const day = Math.min(billingDay, daysInMonth(year, month1));
  return `${year}-${String(month1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export const dayOfMonth = (date: string) => Number(date.slice(8, 10));
