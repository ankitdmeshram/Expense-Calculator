import type { CategoryRef } from '@/features/categories';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import type { Expense } from '../types/expense.types';

/**
 * Filter conditions on expenses ("Amount > 500", "Title contains uber", …).
 * Mirrors Backend/src/modules/expenses/expense.conditions.ts: the same fields, operators and
 * `field.operator.value` text form, used both in our URLs and in the API's `where` parameters.
 */
export type ConditionField = 'amount' | 'category' | 'title' | 'note';
export type ConditionOp =
  | 'eq'
  | 'ne'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'between'
  | 'in'
  | 'nin'
  | 'contains'
  | 'ncontains'
  | 'empty'
  | 'nempty';
export type ConditionMatch = 'all' | 'any';

/**
 * `value` is kept in its text form: an amount ("500"), two amounts ("100,500"),
 * category ids ("food,other"), some text, or '' for operators without a value.
 */
export interface Condition {
  field: ConditionField;
  op: ConditionOp;
  value: string;
}

export interface ConditionSet {
  conditions: Condition[];
  match: ConditionMatch;
}

export const NO_CONDITIONS: ConditionSet = { conditions: [], match: 'all' };
export const MAX_CONDITIONS = 10;
const MAX_TEXT = 100;

type ValueKind = 'amount' | 'categories' | 'text';

export const CONDITION_FIELDS: Record<ConditionField, { label: string; kind: ValueKind; ops: ConditionOp[] }> = {
  amount: { label: 'Amount', kind: 'amount', ops: ['eq', 'ne', 'gt', 'gte', 'lt', 'lte', 'between'] },
  category: { label: 'Category', kind: 'categories', ops: ['in', 'nin'] },
  title: { label: 'Title', kind: 'text', ops: ['contains', 'ncontains', 'eq', 'ne'] },
  note: { label: 'Note', kind: 'text', ops: ['contains', 'ncontains', 'empty', 'nempty'] },
};

/** Words for the operator menu; amounts get symbols too. */
export const OP_LABELS: Record<ConditionOp, string> = {
  eq: 'is equal to (=)',
  ne: 'is not equal to (≠)',
  gt: 'is greater than (>)',
  gte: 'is at least (≥)',
  lt: 'is less than (<)',
  lte: 'is at most (≤)',
  between: 'is between',
  in: 'is any of',
  nin: 'is none of',
  contains: 'contains',
  ncontains: 'doesn’t contain',
  empty: 'is empty',
  nempty: 'is not empty',
};
/** Text fields read better with words: "Title is “Rent”" rather than "Title = Rent". */
const TEXT_OP_LABELS: Partial<Record<ConditionOp, string>> = { eq: 'is exactly', ne: 'is not' };

export const opLabel = (field: ConditionField, op: ConditionOp) =>
  (CONDITION_FIELDS[field].kind === 'text' && TEXT_OP_LABELS[op]) || OP_LABELS[op];

export const needsValue = (op: ConditionOp) => op !== 'empty' && op !== 'nempty';

const AMOUNT = /^\d+(\.\d{1,2})?$/;
const CATEGORY_ID = /^[a-z0-9-]{1,36}$/;

/** Why a condition can't be used (shown in the editor), or null when it's fine. */
export function conditionError({ field, op, value }: Condition): string | null {
  const meta = CONDITION_FIELDS[field];
  if (!meta || !meta.ops.includes(op)) return 'Pick an operator';
  if (!needsValue(op)) return value ? 'This operator takes no value' : null;
  switch (meta.kind) {
    case 'amount': {
      if (op === 'between') {
        const [lo, hi, extra] = value.split(',');
        if (!lo || !hi || extra !== undefined || !AMOUNT.test(lo) || !AMOUNT.test(hi)) return 'Enter both amounts';
        return Number(lo) > Number(hi) ? 'The first amount must not be larger than the second' : null;
      }
      return AMOUNT.test(value) ? null : 'Enter an amount, e.g. 500 or 99.50';
    }
    case 'categories': {
      const ids = value.split(',').filter(Boolean);
      return ids.length > 0 && ids.every((id) => CATEGORY_ID.test(id)) ? null : 'Pick at least one category';
    }
    case 'text':
      return value.trim() && value.trim().length <= MAX_TEXT ? null : `Enter some text (at most ${MAX_TEXT} characters)`;
  }
}

/** "amount.gt.500", the text form in URLs and API calls. */
export const conditionToParam = ({ field, op, value }: Condition) =>
  needsValue(op) ? `${field}.${op}.${value}` : `${field}.${op}`;

/** Parses the text form; null for anything unknown or invalid. */
export function conditionFromParam(text: string): Condition | null {
  const [field = '', op = '', ...rest] = text.split('.');
  if (!Object.hasOwn(CONDITION_FIELDS, field)) return null;
  const condition = { field: field as ConditionField, op: op as ConditionOp, value: rest.join('.') };
  return conditionError(condition) ? null : condition;
}

const WHERE = 'where';
const MATCH = 'match';

/** The conditions in a URL (`?where=…&where=…&match=any`); invalid ones are dropped, not shown as errors. */
export function readConditionSet(params: URLSearchParams): ConditionSet {
  const conditions = params
    .getAll(WHERE)
    .map(conditionFromParam)
    .filter((c): c is Condition => c !== null)
    .slice(0, MAX_CONDITIONS);
  return { conditions, match: params.get(MATCH) === 'any' ? 'any' : 'all' };
}

/** Writes the conditions into `params` (replacing any there). `match` is only written when it matters. */
export function writeConditionSet(params: URLSearchParams, { conditions, match }: ConditionSet): URLSearchParams {
  params.delete(WHERE);
  params.delete(MATCH);
  for (const c of conditions) params.append(WHERE, conditionToParam(c));
  if (match === 'any' && conditions.length > 1) params.set(MATCH, 'any');
  return params;
}

/** The API's query parameters for a set (none when it's empty). */
export const conditionQuery = ({ conditions, match }: ConditionSet) =>
  conditions.length ? { where: conditions.map(conditionToParam), match } : {};

/** "Amount > ₹500", "Category is Food or Transport", "Title contains “uber”", "Note is empty". */
export function describeCondition({ field, op, value }: Condition, categories: CategoryRef[] = []): string {
  const label = CONDITION_FIELDS[field].label;
  const money = (v: string) => formatCurrency(Number(v));
  switch (CONDITION_FIELDS[field].kind) {
    case 'amount': {
      if (op === 'between') {
        const [lo = '', hi = ''] = value.split(',');
        return `${label} ${money(lo)} – ${money(hi)}`;
      }
      const symbol = { eq: '=', ne: '≠', gt: '>', gte: '≥', lt: '<', lte: '≤' }[op as 'eq'];
      return `${label} ${symbol} ${money(value)}`;
    }
    case 'categories': {
      const names = value.split(',').map((id) => categories.find((c) => c.id === id)?.name ?? id);
      const list = names.length > 2 ? `${names.slice(0, 2).join(', ')} +${names.length - 2}` : names.join(' or ');
      return `${label} ${op === 'in' ? 'is' : 'is not'} ${list}`;
    }
    case 'text':
      if (op === 'empty') return `No ${label.toLowerCase()}`;
      if (op === 'nempty') return `Has a ${label.toLowerCase()}`;
      return `${label} ${opLabel(field, op)} “${value}”`;
  }
}

/** The same test the API does in SQL, for the in-browser mock. Text compares ignore case. */
export function matchesCondition(expense: Expense, { field, op, value }: Condition): boolean {
  const lower = value.toLowerCase();
  switch (field) {
    case 'amount': {
      const a = expense.amount;
      if (op === 'between') {
        const [lo, hi] = value.split(',').map(Number) as [number, number];
        return a >= lo && a <= hi;
      }
      const v = Number(value);
      return { eq: a === v, ne: a !== v, gt: a > v, gte: a >= v, lt: a < v, lte: a <= v }[op as 'eq'];
    }
    case 'category': {
      const listed = value.split(',').includes(expense.category.id);
      return op === 'in' ? listed : !listed;
    }
    case 'title':
    case 'note': {
      const text = (field === 'title' ? expense.title : expense.note) ?? null;
      if (op === 'empty') return !text;
      if (op === 'nempty') return !!text;
      const t = (text ?? '').toLowerCase();
      return { contains: t.includes(lower), ncontains: !t.includes(lower), eq: t === lower, ne: t !== lower }[
        op as 'contains'
      ];
    }
  }
}

export const matchesConditions = (expense: Expense, { conditions, match }: ConditionSet) =>
  conditions.length === 0 ||
  (match === 'all'
    ? conditions.every((c) => matchesCondition(expense, c))
    : conditions.some((c) => matchesCondition(expense, c)));
