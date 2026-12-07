import type { Knex } from 'knex';
import { z } from 'zod';
import { CATEGORY_ID_PATTERN } from '../categories/category.schemas.js';

/**
 * Conditions narrow down which expenses count, on any endpoint that reads expenses
 * (the list and the analytics summary), so a dashboard and the list behind it always agree.
 *
 * In a URL each condition is one `where` parameter, `field.operator.value`:
 *   ?where=amount.gt.500&where=category.nin.food,other&where=title.contains.uber&match=any
 * `match=all` (default) needs every condition, `match=any` at least one.
 */
export const CONDITION_OPS = {
  amount: ['eq', 'ne', 'gt', 'gte', 'lt', 'lte', 'between'],
  category: ['in', 'nin'],
  title: ['contains', 'ncontains', 'eq', 'ne'],
  note: ['contains', 'ncontains', 'empty', 'nempty'],
} as const;

export type ConditionField = keyof typeof CONDITION_OPS;
type OpOf<F extends ConditionField> = (typeof CONDITION_OPS)[F][number];

export type Condition =
  | { field: 'amount'; op: Exclude<OpOf<'amount'>, 'between'>; value: number }
  | { field: 'amount'; op: 'between'; value: [number, number] }
  | { field: 'category'; op: OpOf<'category'>; value: string[] }
  | { field: 'title'; op: OpOf<'title'>; value: string }
  | { field: 'note'; op: 'contains' | 'ncontains'; value: string }
  | { field: 'note'; op: 'empty' | 'nempty' };

export type ConditionMatch = 'all' | 'any';

export interface ConditionSet {
  conditions: Condition[];
  match: ConditionMatch;
}

export const NO_CONDITIONS: ConditionSet = { conditions: [], match: 'all' };

export const MAX_CONDITIONS = 10;
const MAX_TEXT = 100;
const MAX_CATEGORIES = 50;

const isField = (f: string): f is ConditionField => Object.hasOwn(CONDITION_OPS, f);
const parseAmount = (s: string) => (/^-?\d+(\.\d{1,2})?$/.test(s) ? Number(s) : null);

/** `amount.gt.500` → a Condition, or an error message saying what's wrong. */
export function parseCondition(raw: string): Condition | string {
  const [field = '', op = '', ...rest] = raw.split('.');
  const value = rest.join('.'); // values may contain dots (500.50, "a.b")
  if (!isField(field)) return `Unknown field “${field}” (use ${Object.keys(CONDITION_OPS).join(', ')})`;
  const ops: readonly string[] = CONDITION_OPS[field];
  if (!ops.includes(op)) return `Unknown operator “${op}” for ${field} (use ${ops.join(', ')})`;

  switch (field) {
    case 'amount': {
      if (op === 'between') {
        const [lo, hi, extra] = value.split(',').map(parseAmount);
        if (lo == null || hi == null || extra !== undefined) return 'amount.between needs two amounts, e.g. 100,500';
        if (lo > hi) return 'amount.between: the first amount must not be larger than the second';
        return { field, op, value: [lo, hi] };
      }
      const amount = parseAmount(value);
      if (amount === null) return `${field}.${op} needs an amount, e.g. 500 or 99.50`;
      return { field, op: op as Exclude<OpOf<'amount'>, 'between'>, value: amount };
    }
    case 'category': {
      const ids = value.split(',').filter(Boolean);
      if (ids.length === 0 || ids.length > MAX_CATEGORIES || !ids.every((id) => CATEGORY_ID_PATTERN.test(id))) {
        return `${field}.${op} needs 1–${MAX_CATEGORIES} category ids, comma-separated`;
      }
      return { field, op: op as OpOf<'category'>, value: [...new Set(ids)] };
    }
    case 'title':
    case 'note': {
      if (op === 'empty' || op === 'nempty') {
        return value ? `note.${op} takes no value` : { field: 'note', op };
      }
      const text = value.trim();
      if (!text || text.length > MAX_TEXT) return `${field}.${op} needs some text (at most ${MAX_TEXT} characters)`;
      return field === 'title'
        ? { field, op: op as OpOf<'title'>, value: text }
        : { field, op: op as 'contains' | 'ncontains', value: text };
    }
  }
}

/**
 * Query fields `where` (one or many) and `match`, parsed into a ConditionSet. Spread into a query schema.
 * A bad condition is a 422 naming the problem.
 */
export const conditionsQueryShape = {
  where: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((raw, ctx) => {
      const list = raw === undefined ? [] : Array.isArray(raw) ? raw : [raw];
      if (list.length > MAX_CONDITIONS) {
        ctx.addIssue({ code: 'custom', message: `At most ${MAX_CONDITIONS} conditions` });
        return z.NEVER;
      }
      const conditions: Condition[] = [];
      for (const item of list) {
        const parsed = parseCondition(item);
        if (typeof parsed === 'string') {
          ctx.addIssue({ code: 'custom', message: parsed });
          return z.NEVER;
        }
        conditions.push(parsed);
      }
      return conditions;
    })
    .meta({
      description:
        'Conditions, repeatable: `field.operator.value`. amount: eq, ne, gt, gte, lt, lte, between (`100,500`); ' +
        'category: in, nin (comma-separated ids); title: contains, ncontains, eq, ne; ' +
        'note: contains, ncontains, empty, nempty (no value).',
      example: 'amount.gt.500',
    }),
  match: z
    .enum(['all', 'any'])
    .default('all')
    .meta({ description: 'Need every condition (all) or at least one (any)' }),
};

const escapeLike = (text: string) => `%${text.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
const AMOUNT_OPERATOR = { eq: '=', ne: '<>', gt: '>', gte: '>=', lt: '<', lte: '<=' } as const;

/** One condition as SQL on the expenses table (`prefix` is its alias, e.g. 'e.'). */
function applyCondition(q: Knex.QueryBuilder, c: Condition, prefix: string) {
  const col = (name: string) => `${prefix}${name}`;
  switch (c.field) {
    case 'amount':
      if (c.op === 'between') q.whereBetween(col('amount'), c.value);
      else q.where(col('amount'), AMOUNT_OPERATOR[c.op], c.value);
      return;
    case 'category':
      if (c.op === 'in') q.whereIn(col('category_id'), c.value);
      else q.whereNotIn(col('category_id'), c.value);
      return;
    case 'title':
      // The column's collation is case-insensitive, so "uber" matches "Uber".
      if (c.op === 'contains') q.where(col('title'), 'like', escapeLike(c.value));
      else if (c.op === 'ncontains') q.whereNot(col('title'), 'like', escapeLike(c.value));
      else if (c.op === 'eq') q.where(col('title'), c.value);
      else q.whereNot(col('title'), c.value);
      return;
    case 'note': {
      if (!('value' in c)) {
        if (c.op === 'empty') q.whereNull(col('note'));
        else q.whereNotNull(col('note'));
        return;
      }
      const pattern = escapeLike(c.value);
      if (c.op === 'contains') q.where(col('note'), 'like', pattern);
      // No note at all also "doesn't contain" the text (NOT LIKE on NULL would drop it).
      else q.where((w) => w.whereNull(col('note')).orWhereNot(col('note'), 'like', pattern));
      return;
    }
  }
}

/** Adds the set's conditions to a query, combined with AND (`all`) or OR (`any`) in one bracket. */
export function applyConditions(q: Knex.QueryBuilder, { conditions, match }: ConditionSet, prefix: string) {
  if (conditions.length === 0) return;
  q.where((group) => {
    for (const c of conditions) {
      if (match === 'all') group.andWhere((w) => applyCondition(w, c, prefix));
      else group.orWhere((w) => applyCondition(w, c, prefix));
    }
  });
}
