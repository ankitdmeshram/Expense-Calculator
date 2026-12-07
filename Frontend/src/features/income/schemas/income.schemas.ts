import { z } from 'zod';

// Same rules as the backend (Backend/src/modules/incomes/income.schemas.ts). Amounts are typed as text.
export const incomeFormSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(100, 'Title is too long'),
  amount: z
    .string()
    .trim()
    .min(1, 'Amount is required')
    .regex(/^\d+(\.\d{1,2})?$/, 'Enter an amount like 125000 or 99.50')
    .transform(Number)
    .refine((n) => n > 0, 'Amount must be more than 0')
    .refine((n) => n <= 9_999_999_999.99, 'Amount is too large'),
  // '' while none is picked yet.
  source: z
    .string()
    .pipe(
      z.enum(
        ['salary', 'business', 'freelance', 'interest', 'dividend', 'rent', 'refund', 'gift', 'other'],
        'Pick a source',
      ),
    ),
  date: z.iso.date('Pick a date').refine((d) => d >= '1900-01-01' && d < '2200-01-01', 'Pick a date after 1900'),
  accountId: z.string(),
  note: z.string().trim().max(500, 'Note is too long'),
});
export type IncomeFormInput = z.input<typeof incomeFormSchema>;
export type IncomeFormValues = z.output<typeof incomeFormSchema>;
