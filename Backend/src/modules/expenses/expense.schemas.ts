import { z } from 'zod';
import { paginationQuerySchema } from '../../shared/validation/pagination.js';
import { EXPENSE_CATEGORIES } from './expense.types.js';

const hasAtMostTwoDecimals = (n: number) => Math.abs(Math.round(n * 100) - n * 100) < 1e-6;

export const createExpenseSchema = z
  .object({
    title: z.string().trim().min(1, 'Title is required').max(100, 'Title is too long').meta({ example: 'Groceries' }),
    amount: z
      .number({ error: 'Amount must be a number' })
      .positive('Amount must be more than 0')
      .max(9_999_999_999.99, 'Amount is too large')
      .refine(hasAtMostTwoDecimals, 'Use at most 2 decimal places')
      .meta({ example: 1249.5 }),
    category: z.enum(EXPENSE_CATEGORIES, { error: 'Pick a category' }).meta({ example: 'food' }),
    date: z.iso.date('Use the format YYYY-MM-DD').meta({ example: '2026-12-07' }),
    note: z
      .string()
      .trim()
      .max(500, 'Note is too long')
      .nullish()
      .transform((v) => v || null)
      .meta({ example: 'Weekly shopping' }),
  })
  .meta({ id: 'CreateExpenseRequest' });

export const listExpensesQuerySchema = paginationQuerySchema.extend({
  category: z.enum(EXPENSE_CATEGORIES).optional(),
});

export const publicExpenseSchema = z
  .object({
    id: z.uuid(),
    title: z.string().meta({ example: 'Groceries' }),
    amount: z.number().meta({ example: 1249.5 }),
    category: z.enum(EXPENSE_CATEGORIES),
    date: z.iso.date().meta({ example: '2026-12-07' }),
    note: z.string().nullable().meta({ example: 'Weekly shopping' }),
    createdAt: z.iso.datetime(),
  })
  .meta({ id: 'Expense' });

export type CreateExpenseDto = z.infer<typeof createExpenseSchema>;
