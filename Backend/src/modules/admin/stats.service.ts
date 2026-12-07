import type { AdminStatsRepository } from './stats.repository.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEKS = 12;
const WINDOW_DAYS = 30;

/** A count now and in the window just before it, so the UI can show the change. */
export interface Trend {
  current: number;
  previous: number;
}

export interface AdminOverview {
  users: { total: number; admins: number; disabled: number };
  /** Sign-ups in the last 30 days vs the 30 before. */
  newUsers: Trend;
  /** Users who recorded an expense or income in the last 30 days vs the 30 before. */
  activeUsers: Trend;
  /** Expenses and incomes recorded in the last 30 days vs the 30 before. */
  entries: Trend;
  /** Last 12 weeks, oldest first, weeks starting Monday (UTC); every week present, 0 if none. */
  signupsByWeek: { weekStart: string; count: number }[];
  generatedAt: string;
}

const isoDay = (d: Date) => d.toISOString().slice(0, 10);

/** Monday 00:00 UTC of the week containing `d`. */
function weekStart(d: Date): Date {
  const day = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const sinceMonday = (day.getUTCDay() + 6) % 7;
  return new Date(day.getTime() - sinceMonday * DAY_MS);
}

/** App-wide numbers for the admin dashboard. */
export class AdminStatsService {
  constructor(
    private readonly stats: AdminStatsRepository,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async overview(): Promise<AdminOverview> {
    const now = this.now();
    const windowStart = new Date(now.getTime() - WINDOW_DAYS * DAY_MS);
    const previousStart = new Date(windowStart.getTime() - WINDOW_DAYS * DAY_MS);
    const firstWeek = new Date(weekStart(now).getTime() - (WEEKS - 1) * 7 * DAY_MS);

    const trend = async (count: (from: Date, to: Date) => Promise<number>): Promise<Trend> => {
      const [current, previous] = await Promise.all([count(windowStart, now), count(previousStart, windowStart)]);
      return { current, previous };
    };

    const [users, newUsers, activeUsers, entries, perDay] = await Promise.all([
      this.stats.userCounts(),
      trend((from, to) => this.stats.signupsBetween(from, to)),
      trend((from, to) => this.stats.activeUsersBetween(from, to)),
      trend((from, to) => this.stats.entriesBetween(from, to)),
      this.stats.signupsPerDay(firstWeek),
    ]);

    const weeks = Array.from({ length: WEEKS }, (_, i) => ({
      weekStart: isoDay(new Date(firstWeek.getTime() + i * 7 * DAY_MS)),
      count: 0,
    }));
    for (const { day, count } of perDay) {
      const index = Math.floor((Date.parse(`${day}T00:00:00Z`) - firstWeek.getTime()) / (7 * DAY_MS));
      const week = weeks[index];
      if (week) week.count += count;
    }

    return { users, newUsers, activeUsers, entries, signupsByWeek: weeks, generatedAt: now.toISOString() };
  }
}
