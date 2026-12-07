import { z } from 'zod';
import { ACCOUNT_TYPES } from './account.types.js';

const hasAtMostTwoDecimals = (n: number) => Math.abs(Math.round(n * 100) - n * 100) < 1e-6;

/** A balance: can be negative (an overdrawn account, a card in credit). */
export const balanceSchema = z
  .number({ error: 'Balance must be a number' })
  .min(-9_999_999_999.99, 'Balance is too large')
  .max(9_999_999_999.99, 'Balance is too large')
  .refine(hasAtMostTwoDecimals, 'Use at most 2 decimal places');

export const balanceDateSchema = z.iso
  .date('Use the format YYYY-MM-DD')
  .refine((d) => d >= '1900-01-01' && d < '2200-01-01', 'Pick a date between 1900 and 2199');

const optionalText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} is too long`)
    .nullish()
    .transform((v) => v || null);

const accountFields = {
  name: z.string().trim().min(1, 'Name is required').max(100, 'Name is too long').meta({ example: 'HDFC Savings' }),
  type: z.enum(ACCOUNT_TYPES, { error: 'Pick an account type' }).meta({ example: 'bank' }),
  institution: optionalText(100, 'Bank or institution').meta({ example: 'HDFC Bank' }),
  includeInNetWorth: z.boolean().default(true).meta({ description: 'Count it in net worth (default true)' }),
  note: optionalText(500, 'Note').meta({ example: 'Salary account, ending 4821' }),
};

/** Update (PUT): every field of the account. Its balances are entered separately. */
export const accountBodySchema = z.object(accountFields).meta({ id: 'AccountRequest' });

/** Create (POST): the account and its balance now. */
export const accountCreateBodySchema = z
  .object({
    ...accountFields,
    balance: balanceSchema.meta({
      example: 125000,
      description: 'Its balance now. For a credit card or a loan taken: what you owe, as a positive number.',
    }),
    balanceDate: balanceDateSchema.meta({ example: '2026-12-07', description: 'The day of that balance' }),
  })
  .meta({ id: 'AccountCreateRequest' });

/** "Update balances": several accounts' balances on one day. */
export const balancesBodySchema = z
  .object({
    asOf: balanceDateSchema.meta({ example: '2026-12-07' }),
    entries: z
      .array(
        z.object({
          accountId: z.uuid('Invalid account id'),
          balance: balanceSchema.meta({ example: 125000 }),
          note: optionalText(200, 'Note'),
        }),
      )
      .min(1, 'Enter at least one balance')
      .max(200, 'Too many balances at once')
      .refine((list) => new Set(list.map((e) => e.accountId)).size === list.length, 'An account appears twice'),
  })
  .meta({ id: 'BalancesRequest' });

export const accountIdParamsSchema = z.object({ id: z.uuid('Invalid account id') });
export const balanceParamsSchema = z.object({ id: z.uuid('Invalid account id'), date: balanceDateSchema });

export const netWorthQuerySchema = z.object({
  months: z.coerce.number().int().min(1).max(120).default(12),
  today: balanceDateSchema.optional().meta({ description: 'The user’s today (default: the server’s)' }),
});

export const publicAccountSchema = z
  .object({
    id: z.uuid(),
    name: z.string().meta({ example: 'HDFC Savings' }),
    type: z.enum(ACCOUNT_TYPES),
    kind: z.enum(['asset', 'liability']),
    institution: z.string().nullable(),
    includeInNetWorth: z.boolean(),
    note: z.string().nullable(),
    archivedAt: z.iso.datetime().nullable(),
    balance: z.number().nullable().meta({ example: 125000 }),
    balanceDate: z.iso.date().nullable(),
    previousBalance: z.number().nullable(),
    previousDate: z.iso.date().nullable(),
    entries: z.int(),
    createdAt: z.iso.datetime(),
  })
  .meta({ id: 'Account' });

export const balanceEntrySchema = z
  .object({
    accountId: z.uuid(),
    asOf: z.iso.date(),
    balance: z.number(),
    note: z.string().nullable(),
  })
  .meta({ id: 'BalanceEntry' });

const pointShape = {
  date: z.iso.date(),
  assets: z.number(),
  liabilities: z.number(),
  netWorth: z.number(),
};
export const netWorthSchema = z
  .object({
    ...pointShape,
    loans: z.number().meta({ description: 'Of liabilities: still owed on loans' }),
    history: z.array(z.object(pointShape)).meta({ description: 'Month ends, oldest first; the last one is today' }),
  })
  .meta({ id: 'NetWorth' });

export type AccountDto = z.infer<typeof accountBodySchema>;
export type AccountCreateDto = z.infer<typeof accountCreateBodySchema>;
export type BalancesDto = z.infer<typeof balancesBodySchema>;
