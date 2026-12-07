import { z } from 'zod';

// Same rules as the backend (Backend/src/modules/subscriptions/subscription.schemas.ts).
// Amounts are typed as text, then turned into numbers.
const amount = z
  .string()
  .trim()
  .min(1, 'Amount is required')
  .regex(/^\d+(\.\d{1,2})?$/, 'Enter an amount like 649 or 99.50')
  .transform(Number)
  .refine((n) => n > 0, 'Amount must be more than 0')
  .refine((n) => n <= 9_999_999_999.99, 'Amount is too large');

export const subscriptionFormSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100, 'Name is too long'),
  amount,
  categoryId: z.string().min(1, 'Pick a category'),
  intervalMonths: z.coerce.number<string>().int().min(1).max(36),
  nextDueDate: z.iso.date('Pick a date'),
  accountId: z.string(),
  note: z.string().trim().max(500, 'Note is too long'),
});
export type SubscriptionFormInput = z.input<typeof subscriptionFormSchema>;
export type SubscriptionFormValues = z.output<typeof subscriptionFormSchema>;

export const paymentFormSchema = z.object({
  amount,
  paidOn: z.iso.date('Pick a date'),
  accountId: z.string(),
  note: z.string().trim().max(500, 'Note is too long'),
});
export type PaymentFormInput = z.input<typeof paymentFormSchema>;
export type PaymentFormValues = z.output<typeof paymentFormSchema>;
