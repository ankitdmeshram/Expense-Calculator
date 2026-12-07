import { z } from 'zod';
import { CATEGORY_ID_PATTERN, categoryRefSchema } from '../categories/category.schemas.js';
import { amountSchema, hasAtMostTwoDecimals } from '../expenses/expense.schemas.js';
import { paidFromSchema, payFromSchema } from '../subscriptions/subscription.schemas.js';
import { LOAN_KINDS, LOAN_TYPES, MAX_ANNUAL_RATE, MAX_TENURE_MONTHS } from './loan.types.js';

const noteSchema = z
  .string()
  .trim()
  .max(500, 'Note is too long')
  .nullish()
  .transform((v) => v || null);

/** 0 or more, at most 2 decimals. */
const moneyOrZeroSchema = z
  .number({ error: 'Amount must be a number' })
  .min(0, 'Can’t be negative')
  .max(9_999_999_999.99, 'Amount is too large')
  .refine(hasAtMostTwoDecimals, 'Use at most 2 decimal places');

const dateSchema = z.iso
  .date('Use the format YYYY-MM-DD')
  .refine((d) => d >= '1900-01-01' && d < '2200-01-01', 'Pick a date between 1900 and 2199');

const hasAtMostThreeDecimals = (n: number) => Math.abs(Math.round(n * 1000) - n * 1000) < 1e-6;

/** Body for both create (POST) and update (PUT): an update replaces every field. */
export const loanBodySchema = z
  .object({
    name: z.string().trim().min(1, 'Name is required').max(100, 'Name is too long').meta({ example: 'HDFC home loan' }),
    type: z.enum(LOAN_TYPES, { error: 'Pick a loan type' }).meta({ example: 'home' }),
    kind: z
      .enum(LOAN_KINDS, { error: 'Pick how it is repaid' })
      .default('emi')
      .meta({
        description:
          '`emi`: fixed EMIs. `flexi`: a limit to withdraw from and repay into, interest on what is used. ' +
          'A flexi loan can’t be changed back.',
      }),
    principal: amountSchema.meta({ example: 3700000, description: 'Sanctioned amount (flexi: the limit)' }),
    disbursedAmount: amountSchema
      .nullish()
      .transform((v) => v ?? null)
      .meta({
        example: 3485000,
        description: 'Paid out so far, if less than sanctioned (optional). EMIs and interest are worked out on it.',
      }),
    annualRate: z
      .number({ error: 'Interest rate must be a number' })
      .min(0, 'Interest rate can’t be negative')
      .max(MAX_ANNUAL_RATE, `At most ${MAX_ANNUAL_RATE}% a year`)
      .refine(hasAtMostThreeDecimals, 'Use at most 3 decimal places')
      .meta({ example: 8.5, description: 'Fixed, % per year (0 for a no-cost EMI)' }),
    tenureMonths: z
      .int('Tenure must be a whole number of months')
      .min(1, 'Tenure must be at least 1 month')
      .max(MAX_TENURE_MONTHS, `At most ${MAX_TENURE_MONTHS} months`)
      .meta({ example: 240 }),
    interestOnlyMonths: z
      .int('Must be a whole number of months')
      .min(0, 'Can’t be negative')
      .max(MAX_TENURE_MONTHS, 'More than the tenure')
      .default(0)
      .meta({ example: 24, description: 'Flexi hybrid: the first dues are interest only (flexi only)' }),
    openingOutstanding: moneyOrZeroSchema
      .nullish()
      .transform((v) => v ?? null)
      .meta({
        example: 450000,
        description: 'Flexi: what is owed now, when tracking starts here (0 when nothing is used yet)',
      }),
    emi: amountSchema
      .nullish()
      .meta({ example: 21696, description: 'As on your loan statement; left out, it is calculated' }),
    categoryId: z
      .string({ error: 'Pick a category' })
      .regex(CATEGORY_ID_PATTERN, 'Pick a category')
      .meta({ example: 'loan-emi' }),
    firstEmiDate: z.iso
      .date('Use the format YYYY-MM-DD')
      .refine((d) => d >= '1900-01-01' && d < '2200-01-01', 'Pick a date between 1900 and 2199')
      .meta({ example: '2025-01-05', description: 'Its day of the month becomes the EMI day' }),
    instalmentsPaid: z
      .int('Must be a whole number')
      .min(0, 'Can’t be negative')
      .max(MAX_TENURE_MONTHS, 'More than the tenure')
      .default(0)
      .meta({ example: 23, description: 'EMIs already paid; the next one is the one to pay' }),
    accountId: payFromSchema.meta({ description: 'EMIs are paid from this account by default (optional)' }),
    note: noteSchema.meta({ example: 'Account no. ending 4821' }),
  })
  .meta({ id: 'LoanRequest' });

/** "Mark paid": what was actually paid (a late fee, a rounding difference…) and when. */
export const loanPayBodySchema = z
  .object({
    amount: moneyOrZeroSchema.meta({
      example: 21696,
      description: 'More than 0; a flexi due of nothing (nothing used) can be marked with 0: no expense',
    }),
    paidOn: z.iso.date('Use the format YYYY-MM-DD').meta({ example: '2026-12-05', description: 'The expense date' }),
    accountId: paidFromSchema,
    note: noteSchema,
  })
  .meta({ id: 'LoanPaymentRequest' });

/** A withdrawal from or repayment into a flexi loan. */
export const loanMovementBodySchema = z
  .object({
    amount: amountSchema.meta({ example: 50000 }),
    date: dateSchema.meta({ example: '2026-12-08' }),
    accountId: paidFromSchema.meta({
      description: 'Withdrawal: the account it went into; repayment: the one it came from. Left out: the loan’s.',
    }),
    note: noteSchema,
  })
  .meta({ id: 'LoanMovementRequest' });

export const loanIdParamsSchema = z.object({ id: z.uuid('Invalid loan id') });
export const loanMovementParamsSchema = z.object({
  id: z.uuid('Invalid loan id'),
  movementId: z.uuid('Invalid movement id'),
});

export const loanMovementSchema = z
  .object({
    id: z.uuid(),
    kind: z.enum(['opening', 'withdrawal', 'repayment', 'principal']).meta({
      description: '`opening`: owed when tracking started; `principal`: the principal part of a due paid',
    }),
    amount: z.number(),
    date: z.iso.date(),
    account: z.object({ id: z.uuid(), name: z.string() }).nullable(),
    dueDate: z.iso.date().nullable(),
    note: z.string().nullable(),
    usedAfter: z.number().meta({ description: 'Outstanding after it' }),
  })
  .meta({ id: 'LoanMovement' });

export const publicLoanSchema = z
  .object({
    id: z.uuid(),
    name: z.string().meta({ example: 'HDFC home loan' }),
    type: z.enum(LOAN_TYPES),
    kind: z.enum(LOAN_KINDS),
    principal: z.number().meta({ example: 2500000 }),
    disbursedAmount: z.number().nullable().meta({ example: 2490000 }),
    annualRate: z.number().meta({ example: 8.5 }),
    tenureMonths: z.int().meta({ example: 240 }),
    interestOnlyMonths: z.int().meta({ example: 0 }),
    emi: z.number().meta({ example: 21696, description: 'Flexi: the EMI of the whole limit (the most it can be)' }),
    category: categoryRefSchema,
    firstEmiDate: z.iso.date(),
    emiDay: z.int().meta({ example: 5 }),
    startDate: z.iso.date().meta({ description: 'First EMI tracked in the app' }),
    nextDueDate: z.iso.date().meta({ description: 'The next unpaid EMI (past the last one once repaid)' }),
    note: z.string().nullable(),
    account: z
      .object({ id: z.uuid(), name: z.string(), type: z.string() })
      .nullable()
      .meta({ description: 'EMIs are paid from this account by default' }),
    paidCount: z.int().meta({ description: 'EMIs paid through the app' }),
    totalPaid: z.number(),
    instalments: z.int().meta({ description: 'EMIs in the schedule' }),
    instalmentsPaid: z.int(),
    nextAmount: z.number().nullable(),
    endDate: z.iso.date().meta({ description: 'The last EMI' }),
    completed: z.boolean(),
    outstanding: z.number(),
    principalPaid: z.number(),
    interestPaid: z.number(),
    totalInterest: z.number(),
    totalPayable: z.number(),
    amountLent: z.number().meta({ description: 'What the EMIs are on: disbursedAmount, else principal' }),
    undisbursed: z.number().meta({ description: 'principal − amountLent' }),
    flexi: z
      .object({
        used: z.number(),
        limit: z.number(),
        available: z.number(),
        nextInterest: z.number().meta({ description: 'Estimated on today’s outstanding' }),
        nextPrincipal: z.number(),
        nextLimit: z.number(),
        emi: z.number().meta({ description: 'The EMI on what is used now, after the interest-only months' }),
        opening: z.number().meta({ description: 'Owed when tracking started' }),
        withdrawn: z.number(),
        repaid: z.number(),
      })
      .nullable()
      .meta({ description: 'Flexi loans only' }),
    createdAt: z.iso.datetime(),
  })
  .meta({ id: 'Loan' });

export type LoanDto = z.infer<typeof loanBodySchema>;
export type LoanPayDto = z.infer<typeof loanPayBodySchema>;
export type LoanMovementDto = z.infer<typeof loanMovementBodySchema>;
