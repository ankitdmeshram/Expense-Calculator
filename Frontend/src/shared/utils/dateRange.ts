/** Calendar-date helpers on 'YYYY-MM-DD' strings, done in UTC so they never shift by a day. */
const DAY_MS = 86_400_000;
const toUtc = (date: string) => Date.parse(`${date}T00:00:00Z`);
const fromUtc = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export const addDaysISO = (date: string, days: number) => fromUtc(toUtc(date) + days * DAY_MS);

/** Days from `from` to `to`, both included. */
export const daysInclusive = (from: string, to: string) => Math.round((toUtc(to) - toUtc(from)) / DAY_MS) + 1;

export const eachDayISO = (from: string, to: string) =>
  Array.from({ length: daysInclusive(from, to) }, (_, i) => addDaysISO(from, i));

/** Every 'YYYY-MM' touched by the range. */
export function eachMonthISO(from: string, to: string): string[] {
  const months: string[] = [];
  const cursor = new Date(`${from.slice(0, 7)}-01T00:00:00Z`);
  while (cursor.toISOString().slice(0, 7) <= to.slice(0, 7)) {
    months.push(cursor.toISOString().slice(0, 7));
    cursor.setUTCMonth(cursor.getUTCMonth() + 1);
  }
  return months;
}

/** 'YYYY-MM-DD' for a local Date (the user's calendar day). */
export function toISODate(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** The dates a chart bucket covers ('YYYY-MM-DD' = that day, 'YYYY-MM' = that month), kept inside `within`. */
export function bucketRange(period: string, within: { from: string; to: string }): { from: string; to: string } {
  if (period.length === 10) return { from: period, to: period };
  const first = `${period}-01`;
  const next = new Date(`${first}T00:00:00Z`);
  next.setUTCMonth(next.getUTCMonth() + 1);
  const last = addDaysISO(fromUtc(next.getTime()), -1);
  return { from: first < within.from ? within.from : first, to: last > within.to ? within.to : last };
}
