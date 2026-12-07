import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import InputAdornment from '@mui/material/InputAdornment';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import { AccountSelect, type AccountOption } from '@/shared/components/AccountSelect';
import { todayISO } from '@/shared/utils/dates';
import { currencySymbol } from '@/shared/utils/formatCurrency';
import { formatDate } from '@/shared/utils/formatDate';
import { getErrorMessage } from '@/shared/utils/getErrorMessage';
import { paymentFormSchema, type PaymentFormInput, type PaymentFormValues } from '../schemas/subscription.schemas';
import { subscriptionService } from '../services/subscriptionService';
import type { PaymentResult, Subscription } from '../types/subscription.types';

const toFormValues = (s: Subscription | null): PaymentFormInput => ({
  amount: s ? (Number.isInteger(s.amount) ? String(s.amount) : s.amount.toFixed(2)) : '',
  paidOn: todayISO(),
  accountId: s?.account?.id ?? '',
  note: '',
});

const NO_ACCOUNTS: AccountOption[] = [];

interface PayDialogProps {
  /** The subscription whose next bill is being paid; null keeps the dialog closed. */
  subscription: Subscription | null;
  /** Accounts it can be paid from (open ones). None: the field is hidden and the default account is used. */
  accounts?: AccountOption[];
  onClose: () => void;
  onPaid: (result: PaymentResult) => void;
}

/** "Mark paid": confirm the amount (prices change) and the date; records it as an expense. */
export function PayDialog({ subscription, accounts = NO_ACCOUNTS, onClose, onPaid }: PayDialogProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PaymentFormInput, unknown, PaymentFormValues>({
    resolver: zodResolver(paymentFormSchema),
    defaultValues: toFormValues(subscription),
  });

  useEffect(() => {
    if (subscription) reset(toFormValues(subscription));
  }, [subscription, reset]);

  const close = () => {
    if (isSubmitting) return;
    setServerError(null); // so the next bill opens without the last error
    onClose();
  };

  const onSubmit = handleSubmit(async ({ note, accountId, ...values }) => {
    if (!subscription) return;
    setServerError(null);
    // No accounts offered: leave it out, so the subscription's own account is used.
    const from = accounts.length ? { accountId: accountId || null } : {};
    try {
      const result = await subscriptionService.pay(subscription.id, { ...values, ...from, note: note || null });
      setServerError(null);
      onPaid(result);
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  });

  return (
    <Dialog open={!!subscription} onClose={close} maxWidth="xs" fullWidth>
      <form onSubmit={onSubmit} noValidate>
        <DialogTitle>Mark paid</DialogTitle>
        <DialogContent>
          {subscription && (
            <DialogContentText sx={{ mb: 2 }}>
              <strong>{subscription.name}</strong>, bill of {formatDate(subscription.nextDueDate)}. It’s recorded as an
              expense in {subscription.category.name}.
            </DialogContentText>
          )}
          <Stack spacing={2}>
            {serverError && <Alert severity="error">{serverError}</Alert>}
            <Stack direction="row" spacing={2}>
              <TextField
                label="Amount paid"
                {...register('amount')}
                error={!!errors.amount}
                helperText={errors.amount?.message}
                sx={{ flex: 1 }}
                slotProps={{
                  input: { startAdornment: <InputAdornment position="start">{currencySymbol()}</InputAdornment> },
                  htmlInput: { inputMode: 'decimal', autoComplete: 'off' },
                }}
              />
              <TextField
                label="Paid on"
                type="date"
                {...register('paidOn')}
                error={!!errors.paidOn}
                helperText={errors.paidOn?.message}
                sx={{ flex: 1 }}
                slotProps={{ inputLabel: { shrink: true } }}
              />
            </Stack>
            {accounts.length > 0 && (
              <Controller
                name="accountId"
                control={control}
                render={({ field: { ref, ...field } }) => (
                  <AccountSelect label="Paid from" {...field} inputRef={ref} options={accounts} />
                )}
              />
            )}
            <TextField
              label="Note (optional)"
              {...register('note')}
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
