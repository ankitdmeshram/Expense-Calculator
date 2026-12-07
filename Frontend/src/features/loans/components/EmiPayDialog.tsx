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
import { currencySymbol, formatCurrency } from '@/shared/utils/formatCurrency';
import { formatDate } from '@/shared/utils/formatDate';
import { getErrorMessage } from '@/shared/utils/getErrorMessage';
import { emiPaymentFormSchema, type EmiPaymentFormInput, type EmiPaymentFormValues } from '../schemas/loan.schemas';
import { loanService } from '../services/loanService';
import type { EmiPaymentResult, Loan } from '../types/loan.types';
import { loanSchedule } from '../utils/loans';

const money = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2));

const toFormValues = (loan: Loan | null): EmiPaymentFormInput => ({
  amount: loan ? money(loan.nextAmount ?? loan.emi) : '',
  paidOn: todayISO(),
  accountId: loan?.account?.id ?? '',
  note: '',
});

const NO_ACCOUNTS: AccountOption[] = [];

interface EmiPayDialogProps {
  /** The loan whose next EMI is being paid; null keeps the dialog closed. */
  loan: Loan | null;
  /** Accounts it can be paid from (open ones). None: the field is hidden and the default account is used. */
  accounts?: AccountOption[];
  onClose: () => void;
  onPaid: (result: EmiPaymentResult) => void;
}

/** "Mark paid" for an EMI: confirm the amount and the date; records it as an expense. */
export function EmiPayDialog({ loan, accounts = NO_ACCOUNTS, onClose, onPaid }: EmiPayDialogProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<EmiPaymentFormInput, unknown, EmiPaymentFormValues>({
    resolver: zodResolver(emiPaymentFormSchema),
    defaultValues: toFormValues(loan),
  });

  useEffect(() => {
    if (loan) reset(toFormValues(loan));
  }, [loan, reset]);

  const close = () => {
    if (isSubmitting) return;
    setServerError(null);
    onClose();
  };

  const onSubmit = handleSubmit(async ({ note, accountId, ...values }) => {
    if (!loan) return;
    setServerError(null);
    // No accounts offered: leave it out, so the loan's own account is used.
    const from = accounts.length ? { accountId: accountId || null } : {};
    try {
      const result = await loanService.pay(loan.id, { ...values, ...from, note: note || null });
      onPaid(result);
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  });

  // How this EMI splits, from the schedule (a flexi due's split is estimated by the server).
  const row = loan && !loan.flexi ? loanSchedule(loan)[loan.instalmentsPaid] : undefined;
  const flexi = loan?.flexi;

  return (
    <Dialog open={!!loan} onClose={close} maxWidth="xs" fullWidth>
      <form onSubmit={onSubmit} noValidate>
        <DialogTitle>{flexi ? 'Mark due paid' : 'Mark EMI paid'}</DialogTitle>
        <DialogContent>
          {loan && flexi && (
            <DialogContentText sx={{ mb: 2 }}>
              <strong>{loan.name}</strong>, due {loan.instalmentsPaid + 1} of {loan.instalments} on{' '}
              {formatDate(loan.nextDueDate)}:{' '}
              {loan.nextAmount
                ? `about ${formatCurrency(flexi.nextInterest)} interest${flexi.nextPrincipal > 0 ? ` + ${formatCurrency(flexi.nextPrincipal)} principal` : ''}, on what you use today. Enter what your statement says; anything over the interest lowers what you owe.`
                : 'nothing is due, as nothing is used. Mark it with 0 (no expense is recorded).'}{' '}
              {loan.nextAmount ? `It’s recorded as an expense in ${loan.category.name}.` : ''}
            </DialogContentText>
          )}
          {loan && !flexi && (
            <DialogContentText sx={{ mb: 2 }}>
              <strong>{loan.name}</strong>, EMI {loan.instalmentsPaid + 1} of {loan.instalments} due{' '}
              {formatDate(loan.nextDueDate)}
              {row && row.interest > 0 && (
                <>
                  {' '}
                  ({formatCurrency(row.principal)} principal + {formatCurrency(row.interest)} interest)
                </>
              )}
              . It’s recorded as an expense in {loan.category.name}.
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
              placeholder="e.g. Auto-debit, late fee included"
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
