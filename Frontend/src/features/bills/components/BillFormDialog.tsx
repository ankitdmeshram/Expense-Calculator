import { useEffect, useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import InputAdornment from "@mui/material/InputAdornment";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";
import { CategoryAvatar, type CategoryRef } from "@/features/categories";
import {
  AccountSelect,
  withAccount,
  type AccountOption,
} from "@/shared/components/AccountSelect";
import { todayISO } from "@/shared/utils/dates";
import { currencySymbol } from "@/shared/utils/formatCurrency";
import { getErrorMessage } from "@/shared/utils/getErrorMessage";
import { INTERVAL_OPTIONS, intervalLabel } from "@/shared/utils/intervals";
import {
  billFormSchema,
  type BillFormInput,
  type BillFormValues,
} from "../schemas/bill.schemas";
import { billService } from "../services/billService";
import type { Bill } from "../types/bill.types";

/** Built-in "Utilities" category: the default for new bills. */
const DEFAULT_CATEGORY_ID = "utilities";

const amountText = (n: number | null) =>
  n === null ? "" : Number.isInteger(n) ? String(n) : n.toFixed(2);

const toFormValues = (b?: Bill | null): BillFormInput =>
  b
    ? {
        name: b.name,
        expectedAmount: amountText(b.expectedAmount),
        categoryId: b.category.id,
        intervalMonths: String(b.intervalMonths),
        nextDueDate: b.nextDueDate,
        accountId: b.account?.id ?? "",
        note: b.note ?? "",
      }
    : {
        name: "",
        expectedAmount: "",
        categoryId: DEFAULT_CATEGORY_ID,
        intervalMonths: "1",
        nextDueDate: todayISO(),
        accountId: "",
        note: "",
      };

interface BillFormDialogProps {
  open: boolean;
  /** Edit this one; add a new one when omitted. */
  bill?: Bill | null;
  categories: CategoryRef[];
  /** Accounts it can be paid from (open ones). None: the field is hidden. */
  accounts?: AccountOption[];
  onClose: () => void;
  onSaved: (bill: Bill) => void;
}

const NO_ACCOUNTS: AccountOption[] = [];

/** Add or edit a bill. */
export function BillFormDialog({
  open,
  bill,
  categories,
  accounts = NO_ACCOUNTS,
  onClose,
  onSaved,
}: BillFormDialogProps) {
  const isEdit = !!bill;
  const fullScreen = useMediaQuery(useTheme().breakpoints.down("sm"));
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<BillFormInput, unknown, BillFormValues>({
    resolver: zodResolver(billFormSchema),
    defaultValues: toFormValues(bill),
  });

  useEffect(() => {
    if (open) reset(toFormValues(bill));
  }, [open, bill, reset]);

  // Keep the current category selectable even if the list hasn't loaded it.
  const options = useMemo(() => {
    const extra = bill?.category;
    return extra && !categories.some((c) => c.id === extra.id)
      ? [...categories, extra]
      : categories;
  }, [categories, bill]);

  const accountOptions = useMemo(
    () => withAccount(accounts, bill?.account),
    [accounts, bill],
  );

  // An odd interval (e.g. 5 months, set through the API) still shows in the menu.
  const intervals = useMemo(() => {
    const months = bill?.intervalMonths;
    return months && !INTERVAL_OPTIONS.some((o) => o.months === months)
      ? [...INTERVAL_OPTIONS, { months, label: intervalLabel(months) }].sort(
          (a, b) => a.months - b.months,
        )
      : INTERVAL_OPTIONS;
  }, [bill]);

  const close = () => {
    if (isSubmitting) return;
    setServerError(null);
    onClose();
  };

  const onSubmit = handleSubmit(async ({ note, accountId, ...values }) => {
    setServerError(null);
    const input = {
      ...values,
      accountId: accountId || null,
      note: note || null,
    };
    try {
      const saved = bill
        ? await billService.update(bill.id, input)
        : await billService.create(input);
      onSaved(saved);
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  });

  return (
    <Dialog
      open={open}
      onClose={close}
      fullScreen={fullScreen}
      maxWidth="xs"
      fullWidth
    >
      <form onSubmit={onSubmit} noValidate>
        <DialogTitle>{isEdit ? "Edit bill" : "Add bill"}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {serverError && <Alert severity="error">{serverError}</Alert>}
            <TextField
              label="Name"
              placeholder="e.g. Electricity, Water, Mobile postpaid"
              autoFocus
              {...register("name")}
              error={!!errors.name}
              helperText={errors.name?.message}
            />
            <Stack direction="row" spacing={2}>
              <TextField
                label="Usually about (optional)"
                placeholder="0.00"
                {...register("expectedAmount")}
                error={!!errors.expectedAmount}
                helperText={
                  errors.expectedAmount?.message ??
                  "You enter the real amount when paying"
                }
                sx={{ flex: 1 }}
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
              <Controller
                name="intervalMonths"
                control={control}
                render={({ field }) => (
                  <TextField select label="Due" {...field} sx={{ flex: 1 }}>
                    {intervals.map((o) => (
                      <MenuItem key={o.months} value={String(o.months)}>
                        {o.label}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              />
            </Stack>
            <TextField
              label="Next due date"
              type="date"
              {...register("nextDueDate")}
              error={!!errors.nextDueDate}
              helperText={
                errors.nextDueDate?.message ??
                (isEdit
                  ? "Changing it (or how often it’s due) restarts the schedule from this date"
                  : "It will be due on this day of the month")
              }
              slotProps={{ inputLabel: { shrink: true } }}
            />
            <Controller
              name="categoryId"
              control={control}
              render={({ field }) => (
                <TextField
                  select
                  label="Category"
                  {...field}
                  error={!!errors.categoryId}
                  helperText={
                    errors.categoryId?.message ??
                    "Its payments are recorded as expenses in this category"
                  }
                  slotProps={{
                    select: {
                      renderValue: (id) =>
                        options.find((c) => c.id === id)?.name ?? "",
                      MenuProps: {
                        slotProps: { paper: { sx: { maxHeight: 360 } } },
                      },
                    },
                  }}
                >
                  {options.map((category) => (
                    <MenuItem
                      key={category.id}
                      value={category.id}
                      sx={{ gap: 1.5 }}
                    >
                      <CategoryAvatar category={category} size={28} />
                      {category.name}
                    </MenuItem>
                  ))}
                </TextField>
              )}
            />
            {accountOptions.length > 0 && (
              <Controller
                name="accountId"
                control={control}
                render={({ field: { ref, ...field } }) => (
                  <AccountSelect
                    label="Pays from (optional)"
                    {...field}
                    inputRef={ref}
                    options={accountOptions}
                    helperText="“Mark paid” takes it from this account (you can change it there)"
                  />
                )}
              />
            )}
            <TextField
              label="Note (optional)"
              placeholder="e.g. Consumer no. 1234567, pay via provider app"
              multiline
              minRows={2}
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
            {isEdit ? "Save changes" : "Add bill"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
