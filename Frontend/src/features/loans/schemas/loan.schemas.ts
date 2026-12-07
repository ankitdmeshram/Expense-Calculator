import { z } from 'zod';

// Same rules as the backend (Backend/src/modules/loans/loan.schemas.ts). Numbers are typed as text.
const money = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required`)
    .regex(/^\d+(\.\d{1,2})?$/, 'Enter an amount like 250000 or 99.50')
    .transform(Number)
    .refine((n) => n > 0, `${label} must be more than 0`)
    .refine((n) => n <= 9_999_999_999.99, `${label} is too large`);

/** Empty → null. */
const optionalMoney = (label: string) =>
  z
    .string()
    .trim()
    .refine((v) => v === '' || /^\d+(\.\d{1,2})?$/.test(v), 'Enter an amount like 21696 or 99.50')
    .transform((v) => (v === '' ? null : Number(v)))
    .refine((n) => n === null || n > 0, `${label} must be more than 0`);

const wholeNumber = (label: string, min: number, max: number) =>
  z
    .string()
    .trim()
    .regex(/^\d+$/, `${label} must be a whole number`)
    .transform(Number)
    .refine((n) => n >= min, `${label} must be at least ${min}`)
    .refine((n) => n <= max, `${label} must be at most ${max}`);

export const loanFormSchema = z
  .object({
    name: z.string().trim().min(1, 'Name is required').max(100, 'Name is too long'),
    type: z.enum(['home', 'car', 'personal', 'education', 'gold', 'card_emi', 'other']),
    principal: money('Amount'),
    disbursedAmount: optionalMoney('Amount'),
    annualRate: z
      .string()
      .trim()
      .regex(/^\d+(\.\d{1,3})?$/, 'Enter a rate like 8.5')
      .transform(Number)
      .refine((n) => n <= 60, 'At most 60% a year'),
    tenureMonths: wholeNumber('Tenure', 1, 480),
    emi: optionalMoney('EMI'),
    categoryId: z.string().min(1, 'Pick a category'),
    firstEmiDate: z.iso
      .date('Pick a date')
      .refine((d) => d >= '1900-01-01' && d < '2200-01-01', 'Pick a date after 1900'),
    instalmentsPaid: wholeNumber('EMIs paid', 0, 480),
    accountId: z.string(),
    note: z.string().trim().max(500, 'Note is too long'),
  })
  .refine((v) => v.disbursedAmount === null || v.disbursedAmount <= v.principal, {
    path: ['disbursedAmount'],
    message: 'Can’t be more than the sanctioned amount',
  });
export type LoanFormInput = z.input<typeof loanFormSchema>;
export type LoanFormValues = z.output<typeof loanFormSchema>;

export const emiPaymentFormSchema = z.object({
  amount: money('Amount'),
  paidOn: z.iso.date('Pick a date'),
  accountId: z.string(),
  note: z.string().trim().max(500, 'Note is too long'),
});
export type EmiPaymentFormInput = z.input<typeof emiPaymentFormSchema>;
export type EmiPaymentFormValues = z.output<typeof emiPaymentFormSchema>;
