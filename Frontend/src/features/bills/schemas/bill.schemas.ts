import { z } from "zod";

// Same rules as the backend (Backend/src/modules/bills/bill.schemas.ts).
// Amounts are typed as text, then turned into numbers.
const AMOUNT_PATTERN = /^\d+(\.\d{1,2})?$/;
const amount = z
  .string()
  .trim()
  .min(1, "Amount is required")
  .regex(AMOUNT_PATTERN, "Enter an amount like 1800 or 1642.50")
  .transform(Number)
  .refine((n) => n > 0, "Amount must be more than 0")
  .refine((n) => n <= 9_999_999_999.99, "Amount is too large");

/** Optional amount: empty means "not known". */
const optionalAmount = z
  .string()
  .trim()
  .refine(
    (v) => v === "" || AMOUNT_PATTERN.test(v),
    "Enter an amount like 1800 or 1642.50",
  )
  .transform((v) => (v === "" ? null : Number(v)))
  .refine((n) => n === null || n > 0, "Amount must be more than 0")
  .refine((n) => n === null || n <= 9_999_999_999.99, "Amount is too large");

export const billFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(100, "Name is too long"),
  expectedAmount: optionalAmount,
  categoryId: z.string().min(1, "Pick a category"),
  intervalMonths: z.coerce.number<string>().int().min(1).max(36),
  nextDueDate: z.iso.date("Pick a date"),
  accountId: z.string(),
  note: z.string().trim().max(500, "Note is too long"),
});
export type BillFormInput = z.input<typeof billFormSchema>;
export type BillFormValues = z.output<typeof billFormSchema>;

export const billPaymentFormSchema = z.object({
  amount,
  paidOn: z.iso.date("Pick a date"),
  accountId: z.string(),
  note: z.string().trim().max(500, "Note is too long"),
});
export type BillPaymentFormInput = z.input<typeof billPaymentFormSchema>;
export type BillPaymentFormValues = z.output<typeof billPaymentFormSchema>;
