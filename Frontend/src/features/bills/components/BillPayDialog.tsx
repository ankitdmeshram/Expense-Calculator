import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import InputAdornment from "@mui/material/InputAdornment";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import {
  AccountSelect,
  type AccountOption,
} from "@/shared/components/AccountSelect";
import { todayISO } from "@/shared/utils/dates";
import { currencySymbol, formatCurrency } from "@/shared/utils/formatCurrency";
import { formatDate } from "@/shared/utils/formatDate";
import { getErrorMessage } from "@/shared/utils/getErrorMessage";
import {
  billPaymentFormSchema,
  type BillPaymentFormInput,
  type BillPaymentFormValues,
} from "../schemas/bill.schemas";
import { billService } from "../services/billService";
import type { Bill, BillPaymentResult } from "../types/bill.types";

// The amount starts empty: it changes every time, so it has to be read off this bill.
const toFormValues = (b: Bill | null): BillPaymentFormInput => ({
  amount: "",
  paidOn: todayISO(),
  accountId: b?.account?.id ?? "",
  note: "",
});

/** "Last ₹1,642 · average ₹1,580 · usually ~₹1,800" under the amount, to compare with the new bill. */
function amountHint(b: Bill | null): string | undefined {
  if (!b) return undefined;
  const parts = [
    b.lastPaidAmount !== null && `Last ${formatCurrency(b.lastPaidAmount)}`,
    b.averagePaid !== null &&
      b.paidCount > 1 &&
      `average ${formatCurrency(b.averagePaid)}`,
    b.expectedAmount !== null && `usually ~${formatCurrency(b.expectedAmount)}`,
  ].filter(Boolean);
  return parts.length ? parts.join(" · ") : "What this bill came to";
}

const NO_ACCOUNTS: AccountOption[] = [];

interface BillPayDialogProps {
  /** The bill whose next due date is being paid; null keeps the dialog closed. */
  bill: Bill | null;
  /** Accounts it can be paid from (open ones). None: the field is hidden and the default account is used. */
  accounts?: AccountOption[];
  onClose: () => void;
  onPaid: (result: BillPaymentResult) => void;
}

/** "Mark paid": enter what the bill came to and when it was paid; records it as an expense. */
export function BillPayDialog({
  bill,
  accounts = NO_ACCOUNTS,
  onClose,
  onPaid,
}: BillPayDialogProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<BillPaymentFormInput, unknown, BillPaymentFormValues>({
    resolver: zodResolver(billPaymentFormSchema),
    defaultValues: toFormValues(bill),
  });

  useEffect(() => {
    if (bill) reset(toFormValues(bill));
  }, [bill, reset]);

  const close = () => {
    if (isSubmitting) return;
    setServerError(null); // so the next bill opens without the last error
    onClose();
  };

  const onSubmit = handleSubmit(async ({ note, accountId, ...values }) => {
    if (!bill) return;
    setServerError(null);
    // No accounts offered: leave it out, so the bill's own account is used.
    const from = accounts.length ? { accountId: accountId || null } : {};
    try {
      const result = await billService.pay(bill.id, {
        ...values,
        ...from,
        note: note || null,
      });
      setServerError(null);
      onPaid(result);
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  });

  return (
    <Dialog open={!!bill} onClose={close} maxWidth="xs" fullWidth>
      <form onSubmit={onSubmit} noValidate>
        <DialogTitle>Mark bill paid</DialogTitle>
        <DialogContent>
          {bill && (
            <DialogContentText sx={{ mb: 2 }}>
              <strong>{bill.name}</strong>, due {formatDate(bill.nextDueDate)}.
              It’s recorded as an expense in {bill.category.name}.
            </DialogContentText>
          )}
          <Stack spacing={2}>
            {serverError && <Alert severity="error">{serverError}</Alert>}
            <TextField
              label="Bill amount"
              placeholder="0.00"
              autoFocus
              {...register("amount")}
              error={!!errors.amount}
              helperText={errors.amount?.message ?? amountHint(bill)}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      {currencySymbol()}
                    </InputAdornment>
                  ),
                },
                htmlInput: { inputMode: "decimal", autoComplete: "off" },
              }}
            />
            <TextField
              label="Paid on"
              type="date"
              {...register("paidOn")}
              error={!!errors.paidOn}
              helperText={errors.paidOn?.message}
              slotProps={{ inputLabel: { shrink: true } }}
            />
            {accounts.length > 0 && (
              <Controller
                name="accountId"
                control={control}
                render={({ field: { ref, ...field } }) => (
                  <AccountSelect
                    label="Paid from"
                    {...field}
                    inputRef={ref}
                    options={accounts}
                  />
                )}
              />
            )}
            <TextField
              label="Note (optional)"
              placeholder="e.g. 312 units"
              {...register("note")}
              error={!!errors.note}
              helperText={errors.note?.message}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={close} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" loading={isSubmitting}>
            Mark paid
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
