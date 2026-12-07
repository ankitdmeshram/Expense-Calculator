import type { Db } from '../../db/knex.js';

type Num = number | string; // COUNT comes back from mysql2 as a string

export interface UserCounts {
  total: number;
  admins: number;
  disabled: number;
}

/** Read-only, app-wide aggregates for the admin overview. */
export interface AdminStatsRepository {
  userCounts(): Promise<UserCounts>;
  /** Users who signed up in [from, to). */
  signupsBetween(from: Date, to: Date): Promise<number>;
  /** Sign-ups per UTC day from `from` on; only days that have any. */
  signupsPerDay(from: Date): Promise<{ day: string; count: number }[]>;
  /** Distinct users who recorded an expense or income in [from, to). */
  activeUsersBetween(from: Date, to: Date): Promise<number>;
  /** Expenses plus incomes recorded in [from, to). */
  entriesBetween(from: Date, to: Date): Promise<number>;
}

export class KnexAdminStatsRepository implements AdminStatsRepository {
  constructor(private readonly db: Db) {}

  async userCounts() {
    const row = await this.db('users')
      .select<{ total: Num; admins: Num; disabled: Num }[]>(
        this.db.raw('COUNT(*) AS total'),
        this.db.raw("COALESCE(SUM(role = 'admin'), 0) AS admins"),
        this.db.raw('COALESCE(SUM(disabled_at IS NOT NULL), 0) AS disabled'),
      )
      .first();
    return { total: Number(row?.total ?? 0), admins: Number(row?.admins ?? 0), disabled: Number(row?.disabled ?? 0) };
  }

  async signupsBetween(from: Date, to: Date) {
    const row = await this.db('users')
      .where('created_at', '>=', from)
      .where('created_at', '<', to)
      .count<{ total: Num }>({ total: '*' })
      .first();
    return Number(row?.total ?? 0);
  }

  async signupsPerDay(from: Date) {
    const rows = await this.db('users')
      .where('created_at', '>=', from)
      .groupByRaw('day')
      .select<{ day: string; count: Num }[]>(
        this.db.raw("DATE_FORMAT(created_at, '%Y-%m-%d') AS day"),
        this.db.raw('COUNT(*) AS count'),
      );
    return rows.map((r) => ({ day: r.day, count: Number(r.count) }));
  }

  async activeUsersBetween(from: Date, to: Date) {
    const recordedIn = (table: 'expenses' | 'incomes') =>
      this.db(table).select('user_id').where('created_at', '>=', from).where('created_at', '<', to);
    const row = await this.db
      .from(recordedIn('expenses').union(recordedIn('incomes')).as('active'))
      .count<{ total: Num }>({ total: '*' })
      .first();
    return Number(row?.total ?? 0);
  }

  async entriesBetween(from: Date, to: Date) {
    const count = async (table: 'expenses' | 'incomes') => {
      const row = await this.db(table)
        .where('created_at', '>=', from)
        .where('created_at', '<', to)
        .count<{ total: Num }>({ total: '*' })
        .first();
      return Number(row?.total ?? 0);
    };
    const [expenses, incomes] = await Promise.all([count('expenses'), count('incomes')]);
    return expenses + incomes;
  }
}
