import { z } from 'zod';
import { categoryRefSchema } from '../categories/category.schemas.js';
import { conditionsQueryShape } from '../expenses/expense.conditions.js';
import { MAX_RANGE_DAYS } from './analytics.types.js';
import { daysInclusive } from './dateRange.js';

export const summaryQuerySchema = z
  .object({
    from: z.iso.date('Use the format YYYY-MM-DD').meta({ example: '2026-12-01', description: 'First day, included' }),
    to: z.iso.date('Use the format YYYY-MM-DD').meta({ example: '2026-12-31', description: 'Last day, included' }),
    ...conditionsQueryShape,
  })
  .refine(({ from, to }) => from <= to, { message: '“from” must be on or before “to”', path: ['to'] })
  .refine(({ from, to }) => daysInclusive(from, to) <= MAX_RANGE_DAYS, {
    message: `The range can be at most ${MAX_RANGE_DAYS} days`,
    path: ['to'],
  });

const totals = { amount: z.number().meta({ example: 12500.5 }), count: z.int().meta({ example: 42 }) };

export const summarySchema = z
  .object({
    from: z.iso.date(),
    to: z.iso.date(),
    granularity: z.enum(['day', 'month']).meta({ description: 'Per day up to 62 days, otherwise per month' }),
    total: z.object({ ...totals, dailyAverage: z.number() }),
    previous: z
      .object({ from: z.iso.date(), to: z.iso.date(), ...totals })
      .meta({ description: 'The same number of days right before `from`, for comparison' }),
    byCategory: z.array(
      z.object({
        category: categoryRefSchema,
        ...totals,
        share: z.number().meta({ description: 'Part of the total, 0–1' }),
        previousAmount: z.number().meta({ description: 'This category in the previous period (0 if nothing)' }),
      }),
    ),
    overTime: z.array(
      z.object({ period: z.string().meta({ description: "'YYYY-MM-DD' or 'YYYY-MM'" }), ...totals }),
    ),
    byWeekday: z.array(z.object({ weekday: z.int().meta({ description: '1 = Monday … 7 = Sunday' }), ...totals })),
  })
  .meta({ id: 'SpendingSummary' });
