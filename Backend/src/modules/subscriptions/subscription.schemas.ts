import { z } from 'zod';
import { CATEGORY_ID_PATTERN, categoryRefSchema } from '../categories/category.schemas.js';
import { amountSchema } from '../expenses/expense.schemas.js';
import { MAX_INTERVAL_MONTHS } from './subscription.types.js';

/** Where the money comes from: one of the user's open accounts, or null (not tracked). */
export const payFromSchema = z
  .uuid('Pick one of your accounts')
  .nullish()
  .transform((v) => v ?? null);

/** In "Mark paid": left out = the default account; null = not tracked this time. */
export const paidFromSchema = z
  .uuid('Pick one of your accounts')
  .nullable()
  .optional()
  .meta({ description: 'The account it was paid from. Left out: the default one; null: not tracked.' });

const accountRefSchema = z.object({ id: z.uuid(), name: z.string(), type: z.string() });

const noteSchema = z
  .string()
  .trim()
  .max(500, 'Note is too long')
  .nullish()
  .transform((v) => v || null);

/** Body for both create (POST) and update (PUT): an update replaces every field. */
export const subscriptionBodySchema = z
  .object({
    name: z.string().trim().min(1, 'Name is required').max(100, 'Name is too long').meta({ example: 'Netflix' }),
    amount: amountSchema.meta({ example: 649 }),
    categoryId: z
      .string({ error: 'Pick a category' })
      .regex(CATEGORY_ID_PATTERN, 'Pick a category')
      .meta({ example: 'subscriptions' }),
    intervalMonths: z
      .int('Pick how often it bills')
      .min(1, 'Pick how often it bills')
      .max(MAX_INTERVAL_MONTHS, `At most every ${MAX_INTERVAL_MONTHS} months`)
      .meta({ example: 1, description: '1 monthly, 3 quarterly, 6 half-yearly, 12 yearly' }),
    nextDueDate: z.iso
      .date('Use the format YYYY-MM-DD')
      .meta({ example: '2026-12-15', description: 'The next bill; its day of the month becomes the billing day' }),
    accountId: payFromSchema.meta({ description: 'Pays from this account by default (optional)' }),
    note: noteSchema.meta({ example: 'Family plan' }),
  })
  .meta({ id: 'SubscriptionRequest' });

/** "Mark paid": what was actually paid (the price may have changed) and when. */
export const payBodySchema = z
  .object({
    amount: amountSchema.meta({ example: 649 }),
    paidOn: z.iso.date('Use the format YYYY-MM-DD').meta({ example: '2026-12-15', description: 'The expense date' }),
    accountId: paidFromSchema,
    note: noteSchema,
  })
  .meta({ id: 'SubscriptionPaymentRequest' });

export const statusBodySchema = z
  .object({ status: z.enum(['active', 'paused', 'cancelled'], { error: 'Pick a status' }) })
  .meta({ id: 'SubscriptionStatusRequest' });

export const subscriptionIdParamsSchema = z.object({ id: z.uuid('Invalid subscription id') });

export const publicSubscriptionSchema = z
  .object({
    id: z.uuid(),
    name: z.string().meta({ example: 'Netflix' }),
    amount: z.number().meta({ example: 649 }),
    category: categoryRefSchema,
    intervalMonths: z.int().meta({ example: 1 }),
    billingDay: z.int().meta({ example: 15 }),
    startDate: z.iso.date(),
    nextDueDate: z.iso.date().meta({ description: 'The next bill not yet paid or skipped' }),
    status: z.enum(['active', 'paused', 'cancelled']),
    note: z.string().nullable(),
    account: accountRefSchema.nullable().meta({ description: 'Pays from this account by default' }),
    paidCount: z.int().meta({ description: 'Bills paid through the app' }),
    totalPaid: z.number(),
    monthlyCost: z.number().meta({ description: 'amount ÷ intervalMonths', example: 649 }),
    createdAt: z.iso.datetime(),
  })
  .meta({ id: 'Subscription' });

export type SubscriptionDto = z.infer<typeof subscriptionBodySchema>;
export type PayDto = z.infer<typeof payBodySchema>;
export type StatusDto = z.infer<typeof statusBodySchema>;
