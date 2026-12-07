import { z } from 'zod';

// Same rules as the backend (Backend/src/modules/accounts/account.schemas.ts). Numbers are typed as text.

const SIGNED_AMOUNT = /^-?\d+(\.\d{1,2})?$/;
const MAX = 9_999_999_999.99;

/** A balance as typed: can be negative; '' is null. */
export const balanceText = z
  .string()
  .trim()
  .transform((v) => v.replace(/,/g, ''))
  .refine((v) => v === '' || SIGNED_AMOUNT.test(v), 'Enter an amount like 125000 or -300.50')
  .transform((v) => (v === '' ? null : Number(v)))
  .refine((n) => n === null || Math.abs(n) <= MAX, 'Too large');

const dateField = z.iso
  .date('Pick a date')
  .refine((d) => d >= '1900-01-01' && d < '2200-01-01', 'Pick a date after 1900');

/** Add or edit an account. Adding also asks for its balance now (`requireBalance`). */
export const accountFormSchema = (requireBalance: boolean) =>
  z.object({
    name: z.string().trim().min(1, 'Name is required').max(100, 'Name is too long'),
    type: z.enum([
      'bank',
      'cash',
      'wallet',
      'deposit',
      'retirement',
      'investment',
      'gold',
      'property',
      'lent',
      'other_asset',
      'credit_card',
      'borrowed',
      'other_liability',
    ]),
    institution: z.string().trim().max(100, 'Too long'),
    includeInNetWorth: z.boolean(),
    note: z.string().trim().max(500, 'Note is too long'),
    balance: balanceText.refine((n) => !requireBalance || n !== null, 'Enter its balance now'),
    balanceDate: dateField,
  });
export type AccountFormInput = z.input<ReturnType<typeof accountFormSchema>>;
export type AccountFormValues = z.output<ReturnType<typeof accountFormSchema>>;

/** "Update balances": a date, and a balance per account (empty: leave that account as it is). */
export const balancesFormSchema = z.object({
  asOf: dateField,
  entries: z.array(z.object({ accountId: z.string(), balance: balanceText })),
});
export type BalancesFormInput = z.input<typeof balancesFormSchema>;
export type BalancesFormValues = z.output<typeof balancesFormSchema>;

/** "Move money" between two of your accounts. */
export const transferFormSchema = z
  .object({
    fromAccountId: z.string().min(1, 'Pick an account'),
    toAccountId: z.string().min(1, 'Pick an account'),
    amount: z
      .string()
      .trim()
      .transform((v) => v.replace(/,/g, ''))
      .refine((v) => /^\d+(\.\d{1,2})?$/.test(v), 'Enter an amount like 5000 or 99.50')
      .transform(Number)
      .refine((n) => n > 0, 'Amount must be more than 0')
      .refine((n) => n <= MAX, 'Too large'),
    date: dateField,
    note: z.string().trim().max(500, 'Note is too long'),
  })
  .refine((v) => v.fromAccountId !== v.toAccountId, { path: ['toAccountId'], message: 'Pick a different account' });
export type TransferFormInput = z.input<typeof transferFormSchema>;
export type TransferFormValues = z.output<typeof transferFormSchema>;
