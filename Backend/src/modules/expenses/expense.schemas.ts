import { z } from 'zod';
import { paginationQuerySchema } from '../../shared/validation/pagination.js';
import { conditionsQueryShape } from './expense.conditions.js';
import { CATEGORY_ID_PATTERN, categoryIdSchema, categoryRefSchema } from '../categories/category.schemas.js';

export const hasAtMostTwoDecimals = (n: number) => Math.abs(Math.round(n * 100) - n * 100) < 1e-6;

/** A money amount: more than 0, at most 2 decimals, fits DECIMAL(12,2). */
export const amountSchema = z
  .number({ error: 'Amount must be a number' })
  .positive('Amount must be more than 0')
  .max(9_999_999_999.99, 'Amount is too large')
  .refine(hasAtMostTwoDecimals, 'Use at most 2 decimal places');

/** Body for both create (POST) and update (PUT): an update replaces every field. */
export const expenseBodySchema = z
  .object({
    title: z.string().trim().min(1, 'Title is required').max(100, 'Title is too long').meta({ example: 'Groceries' }),
    amount: amountSchema.meta({ example: 1249.5 }),
    categoryId: z
      .string({ error: 'Pick a category' })
      .regex(CATEGORY_ID_PATTERN, 'Pick a category')
      .meta({ example: 'food', description: 'A built-in id or one of your categories' }),
    date: z.iso.date('Use the format YYYY-MM-DD').meta({ example: '2026-12-07' }),
    note: z
      .string()
      .trim()
      .max(500, 'Note is too long')
      .nullish()
      .transform((v) => v || null)
      .meta({ example: 'Weekly shopping' }),
    accountId: z
      .uuid('Pick an account')
      .nullish()
      .transform((v) => v ?? null)
      .meta({ description: 'The account that paid it (optional): its balance goes down (a card’s owed goes up)' }),
  })
  .meta({ id: 'ExpenseRequest' });

export const expenseIdParamsSchema = z.object({
  id: z.uuid('Invalid expense id'),
});

export const listExpensesQuerySchema = paginationQuerySchema
  .extend({
    categoryId: categoryIdSchema.optional(),
    accountId: z.uuid('Invalid account id').optional().meta({ description: 'Only those paid from this account' }),
    from: z.iso
      .date('Use the format YYYY-MM-DD')
      .optional()
      .meta({ description: 'Only expenses on or after this date' }),
    to: z.iso
      .date('Use the format YYYY-MM-DD')
      .optional()
      .meta({ description: 'Only expenses on or before this date' }),
    ...conditionsQueryShape,
  })
  .refine(({ from, to }) => !from || !to || from <= to, { message: '“from” must be on or before “to”', path: ['to'] });

export const publicExpenseSchema = z
  .object({
    id: z.uuid(),
    title: z.string().meta({ example: 'Groceries' }),
    amount: z.number().meta({ example: 1249.5 }),
    category: categoryRefSchema,
    date: z.iso.date().meta({ example: '2026-12-07' }),
    note: z.string().nullable().meta({ example: 'Weekly shopping' }),
    account: z
      .object({ id: z.uuid(), name: z.string(), type: z.string() })
      .nullable()
      .meta({ description: 'The account that paid it' }),
    createdAt: z.iso.datetime(),
  })
  .meta({ id: 'Expense' });

export type ExpenseDto = z.infer<typeof expenseBodySchema>;
