import { z } from 'zod';
import { paginationQuerySchema } from '../../shared/validation/pagination.js';
import { daysInclusive } from '../analytics/dateRange.js';
import { amountSchema } from '../expenses/expense.schemas.js';
import { INCOME_SOURCES, MAX_SUMMARY_DAYS } from './income.types.js';

const dateSchema = z.iso
  .date('Use the format YYYY-MM-DD')
  .refine((d) => d >= '1900-01-01' && d < '2200-01-01', 'Pick a date between 1900 and 2199');

/** Body for both create (POST) and update (PUT): an update replaces every field. */
export const incomeBodySchema = z
  .object({
    title: z.string().trim().min(1, 'Title is required').max(100, 'Title is too long').meta({ example: 'Salary' }),
    amount: amountSchema.meta({ example: 125000 }),
    source: z.enum(INCOME_SOURCES, { error: 'Pick a source' }).meta({ example: 'salary' }),
    date: dateSchema.meta({ example: '2026-12-01' }),
    accountId: z
      .uuid('Pick one of your accounts')
      .nullish()
      .transform((v) => v ?? null)
      .meta({
        description: 'The account it went into (optional): its balance goes up; on a card, what is owed goes down',
      }),
    note: z
      .string()
      .trim()
      .max(500, 'Note is too long')
      .nullish()
      .transform((v) => v || null)
      .meta({ example: 'November, with bonus' }),
  })
  .meta({ id: 'IncomeRequest' });

export const incomeIdParamsSchema = z.object({ id: z.uuid('Invalid income id') });

const filters = {
  source: z.enum(INCOME_SOURCES).optional(),
  accountId: z.uuid('Invalid account id').optional().meta({ description: 'Only income into this account' }),
};

export const listIncomesQuerySchema = paginationQuerySchema
  .extend({
    ...filters,
    from: z.iso.date('Use the format YYYY-MM-DD').optional().meta({ description: 'On or after this date' }),
    to: z.iso.date('Use the format YYYY-MM-DD').optional().meta({ description: 'On or before this date' }),
  })
  .refine(({ from, to }) => !from || !to || from <= to, { message: '“from” must be on or before “to”', path: ['to'] });

export const incomeSummaryQuerySchema = z
  .object({
    from: z.iso.date('Use the format YYYY-MM-DD').meta({ example: '2026-12-01', description: 'First day, included' }),
    to: z.iso.date('Use the format YYYY-MM-DD').meta({ example: '2026-12-31', description: 'Last day, included' }),
    ...filters,
  })
  .refine(({ from, to }) => from <= to, { message: '“from” must be on or before “to”', path: ['to'] })
  .refine(({ from, to }) => daysInclusive(from, to) <= MAX_SUMMARY_DAYS, {
    message: `The range can be at most ${MAX_SUMMARY_DAYS} days`,
    path: ['to'],
  });

const accountRefSchema = z.object({ id: z.uuid(), name: z.string(), type: z.string() });

export const publicIncomeSchema = z
  .object({
    id: z.uuid(),
    title: z.string().meta({ example: 'Salary' }),
    amount: z.number().meta({ example: 125000 }),
    source: z.enum(INCOME_SOURCES),
    date: z.iso.date(),
    account: accountRefSchema.nullable(),
    note: z.string().nullable(),
    createdAt: z.iso.datetime(),
  })
  .meta({ id: 'Income' });

const totals = { amount: z.number().meta({ example: 135000 }), count: z.int().meta({ example: 3 }) };

export const incomeSummarySchema = z
  .object({
    from: z.iso.date(),
    to: z.iso.date(),
    total: z.object(totals),
    previous: z
      .object({ from: z.iso.date(), to: z.iso.date(), ...totals })
      .meta({ description: 'The same number of days right before `from`' }),
    bySource: z.array(
      z.object({
        source: z.enum(INCOME_SOURCES),
        ...totals,
        share: z.number().meta({ description: 'Part of the total, 0–1' }),
      }),
    ),
  })
  .meta({ id: 'IncomeSummary' });

export type IncomeDto = z.infer<typeof incomeBodySchema>;
