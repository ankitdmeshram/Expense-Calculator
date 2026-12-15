import { z } from "zod";
import {
  CATEGORY_ID_PATTERN,
  categoryRefSchema,
} from "../categories/category.schemas.js";
import { amountSchema } from "../expenses/expense.schemas.js";
import {
  paidFromSchema,
  payFromSchema,
} from "../subscriptions/subscription.schemas.js";
import { MAX_INTERVAL_MONTHS } from "./bill.types.js";

const accountRefSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  type: z.string(),
});

const noteSchema = z
  .string()
  .trim()
  .max(500, "Note is too long")
  .nullish()
  .transform((v) => v || null);

/** Body for both create (POST) and update (PUT): an update replaces every field. */
export const billBodySchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Name is required")
      .max(100, "Name is too long")
      .meta({ example: "Electricity" }),
    expectedAmount: amountSchema
      .nullish()
      .transform((v) => v ?? null)
      .meta({
        example: 1800,
        description: "A typical bill, for planning (optional)",
      }),
    categoryId: z
      .string({ error: "Pick a category" })
      .regex(CATEGORY_ID_PATTERN, "Pick a category")
      .meta({ example: "utilities" }),
    intervalMonths: z
      .int("Pick how often it’s due")
      .min(1, "Pick how often it’s due")
      .max(MAX_INTERVAL_MONTHS, `At most every ${MAX_INTERVAL_MONTHS} months`)
      .meta({
        example: 1,
        description: "1 monthly, 2 bi-monthly, 3 quarterly, 12 yearly",
      }),
    nextDueDate: z.iso
      .date("Use the format YYYY-MM-DD")
      .meta({
        example: "2026-12-20",
        description: "The next bill; its day of the month becomes the due day",
      }),
    accountId: payFromSchema.meta({
      description: "Pays from this account by default (optional)",
    }),
    note: noteSchema.meta({ example: "Consumer no. 1234567" }),
  })
  .meta({ id: "BillRequest" });

/** "Mark paid": what this bill actually came to, and when it was paid. */
export const billPayBodySchema = z
  .object({
    amount: amountSchema.meta({ example: 1642.5 }),
    paidOn: z.iso
      .date("Use the format YYYY-MM-DD")
      .meta({ example: "2026-12-18", description: "The expense date" }),
    accountId: paidFromSchema,
    note: noteSchema,
  })
  .meta({ id: "BillPaymentRequest" });

export const billStatusBodySchema = z
  .object({
    status: z.enum(["active", "paused", "stopped"], { error: "Pick a status" }),
  })
  .meta({ id: "BillStatusRequest" });

export const billIdParamsSchema = z.object({ id: z.uuid("Invalid bill id") });

export const publicBillSchema = z
  .object({
    id: z.uuid(),
    name: z.string().meta({ example: "Electricity" }),
    expectedAmount: z.number().nullable().meta({ example: 1800 }),
    category: categoryRefSchema,
    intervalMonths: z.int().meta({ example: 1 }),
    billingDay: z.int().meta({ example: 20 }),
    startDate: z.iso.date(),
    nextDueDate: z.iso
      .date()
      .meta({ description: "The next bill not yet paid or skipped" }),
    status: z.enum(["active", "paused", "stopped"]),
    note: z.string().nullable(),
    account: accountRefSchema
      .nullable()
      .meta({ description: "Pays from this account by default" }),
    paidCount: z.int().meta({ description: "Bills paid through the app" }),
    totalPaid: z.number(),
    lastPaidAmount: z.number().nullable(),
    lastPaidOn: z.iso.date().nullable(),
    averagePaid: z.number().nullable(),
    estimatedAmount: z
      .number()
      .nullable()
      .meta({ description: "expectedAmount, else lastPaidAmount" }),
    monthlyEstimate: z
      .number()
      .nullable()
      .meta({ description: "estimatedAmount ÷ intervalMonths" }),
    createdAt: z.iso.datetime(),
  })
  .meta({ id: "Bill" });

export type BillDto = z.infer<typeof billBodySchema>;
export type BillPayDto = z.infer<typeof billPayBodySchema>;
export type BillStatusDto = z.infer<typeof billStatusBodySchema>;
