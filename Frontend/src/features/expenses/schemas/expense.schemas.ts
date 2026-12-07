import { z } from 'zod';

// Same rules as the backend (Backend/src/modules/expenses/expense.schemas.ts).
// The amount is typed as text, then turned into a number.
export const expenseFormSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(100, 'Title is too long'),
  amount: z
    .string()
    .trim()
    .min(1, 'Amount is required')
    .regex(/^\d+(\.\d{1,2})?$/, 'Enter an amount like 250 or 99.50')
    .transform(Number)
    .refine((n) => n > 0, 'Amount must be more than 0')
    .refine((n) => n <= 9_999_999_999.99, 'Amount is too large'),
  categoryId: z.string().min(1, 'Pick a category'),
  date: z.iso.date('Pick a date'),
  note: z.string().trim().max(500, 'Note is too long'),
  /** '' while no account is picked. */
  accountId: z.string(),
});

/** What the form fields hold (amount as text). */
export type ExpenseFormInput = z.input<typeof expenseFormSchema>;
/** What submitting produces (amount as a number). */
export type ExpenseFormValues = z.output<typeof expenseFormSchema>;
