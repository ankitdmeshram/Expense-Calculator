import { z } from 'zod';
import { paginationQuerySchema } from '../../shared/validation/pagination.js';
import { amountSchema } from '../expenses/expense.schemas.js';

/** Body for both create (POST) and update (PUT): an update replaces every field. */
export const transferBodySchema = z
  .object({
    fromAccountId: z.uuid('Pick the account it comes from').meta({ description: 'Money leaves this account' }),
    toAccountId: z.uuid('Pick the account it goes to').meta({
      description: 'Money arrives here. For a credit card or money borrowed: what is owed goes down (a bill paid).',
    }),
    amount: amountSchema.meta({ example: 9100 }),
    date: z.iso
      .date('Use the format YYYY-MM-DD')
      .refine((d) => d >= '1900-01-01' && d < '2200-01-01', 'Pick a date between 1900 and 2199')
      .meta({ example: '2026-12-07' }),
    note: z
      .string()
      .trim()
      .max(500, 'Note is too long')
      .nullish()
      .transform((v) => v || null)
      .meta({ example: 'Amex bill for November' }),
  })
  .refine((t) => t.fromAccountId !== t.toAccountId, {
    path: ['toAccountId'],
    message: 'Pick a different account',
  })
  .meta({ id: 'TransferRequest' });

export const transferIdParamsSchema = z.object({ id: z.uuid('Invalid transfer id') });

export const listTransfersQuerySchema = paginationQuerySchema
  .extend({
    accountId: z.uuid('Invalid account id').optional().meta({ description: 'Only those from or to this account' }),
    from: z.iso.date('Use the format YYYY-MM-DD').optional().meta({ description: 'On or after this date' }),
    to: z.iso.date('Use the format YYYY-MM-DD').optional().meta({ description: 'On or before this date' }),
  })
  .refine(({ from, to }) => !from || !to || from <= to, { message: '“from” must be on or before “to”', path: ['to'] });

const accountRefSchema = z.object({ id: z.uuid(), name: z.string(), type: z.string() });

export const publicTransferSchema = z
  .object({
    id: z.uuid(),
    from: accountRefSchema,
    to: accountRefSchema,
    amount: z.number().meta({ example: 9100 }),
    date: z.iso.date(),
    note: z.string().nullable(),
    createdAt: z.iso.datetime(),
  })
  .meta({ id: 'Transfer' });

export type TransferDto = z.infer<typeof transferBodySchema>;
