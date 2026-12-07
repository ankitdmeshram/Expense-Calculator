import { randomUUID } from 'node:crypto';
import type { Knex } from 'knex';
import type { Db } from '../../db/knex.js';
import type { PageParams, Paginated } from '../../shared/types/pagination.js';

export interface AuditEntryData {
  actorId: string | null; // null once the acting admin is deleted
  actorEmail: string;
  action: string;
  targetId: string | null;
  targetEmail: string | null;
  details: Record<string, unknown> | null;
}

export interface AuditEntry extends AuditEntryData {
  id: string;
  createdAt: Date;
}

export interface ListAuditParams extends PageParams {
  targetId?: string;
}

/** Append-only record of admin actions. */
export interface AuditLog {
  record(entry: AuditEntryData): Promise<void>;
  list(params: ListAuditParams): Promise<Paginated<AuditEntry>>;
}

interface AuditRow {
  id: string;
  actor_id: string | null;
  actor_email: string;
  action: string;
  target_id: string | null;
  target_email: string | null;
  details: string | Record<string, unknown> | null;
  created_at: Date;
}

declare module 'knex/types/tables.js' {
  interface Tables {
    admin_audit_log: Knex.CompositeTableType<
      AuditRow,
      Omit<AuditRow, 'created_at' | 'details'> & { details: string | null }
    >;
  }
}

// mysql2 usually parses JSON columns already, but not on every server/driver combination.
const parseDetails = (value: AuditRow['details']) => (typeof value === 'string' ? JSON.parse(value) : value);

const toEntry = (row: AuditRow): AuditEntry => ({
  id: row.id,
  actorId: row.actor_id,
  actorEmail: row.actor_email,
  action: row.action,
  targetId: row.target_id,
  targetEmail: row.target_email,
  details: parseDetails(row.details),
  createdAt: row.created_at,
});

export class KnexAuditLog implements AuditLog {
  constructor(private readonly db: Db) {}

  async record(entry: AuditEntryData) {
    await this.db('admin_audit_log').insert({
      id: randomUUID(),
      actor_id: entry.actorId,
      actor_email: entry.actorEmail,
      action: entry.action,
      target_id: entry.targetId,
      target_email: entry.targetEmail,
      details: entry.details ? JSON.stringify(entry.details) : null,
    });
  }

  async list({ page, pageSize, targetId }: ListAuditParams) {
    const query = this.db('admin_audit_log').modify((q) => {
      if (targetId) q.where({ target_id: targetId });
    });
    const [rows, countRow] = await Promise.all([
      query
        .clone()
        .orderBy('created_at', 'desc')
        .limit(pageSize)
        .offset((page - 1) * pageSize),
      query.clone().count<{ total: number | string }>({ total: '*' }).first(),
    ]);
    return { items: rows.map(toEntry), total: Number(countRow?.total ?? 0), page, pageSize };
  }
}
