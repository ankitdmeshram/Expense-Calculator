import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import InputAdornment from '@mui/material/InputAdornment';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import { HttpError } from '@/services/http/httpClient';
import { AccountSelect, withAccount, type AccountOption } from '@/shared/components/AccountSelect';
import { todayISO } from '@/shared/utils/dates';
import { currencySymbol, formatCurrency } from '@/shared/utils/formatCurrency';
import { getErrorMessage } from '@/shared/utils/getErrorMessage';
import {
  loanMovementFormSchema,
  type LoanMovementFormInput,
  type LoanMovementFormValues,
} from '../schemas/loan.schemas';
import { loanService } from '../services/loanService';
import type { Loan } from '../types/loan.types';

export type FlexiMoveKind = 'withdrawal' | 'repayment';

const money = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2));
const NO_ACCOUNTS: AccountOption[] = [];

const toFormValues = (loan: Loan | null): LoanMovementFormInput => ({
  amount: '',
  date: todayISO(),
  accountId: loan?.account?.id ?? '',
  note: '',
});

interface FlexiMoveDialogProps {
  /** The flexi loan and what is being recorded; null keeps the dialog closed. */
  target: { loan: Loan; kind: FlexiMoveKind } | null;
  /** Accounts the money can go into or come from (open ones). None: the field is hidden. */
  accounts?: AccountOption[];
  onClose: () => void;
  onDone: (loan: Loan, kind: FlexiMoveKind, amount: number) => void;
}

/**
 * Withdraw from a flexi loan (into an account) or repay into it (from one). A repayment lowers what is owed; it
 * isn't spending. Quick picks fill in everything available / everything owed.
 */
export function FlexiMoveDialog({ target, accounts = NO_ACCOUNTS, onClose, onDone }: FlexiMoveDialogProps) {
  const loan = target?.loan ?? null;
  const withdrawing = target?.kind === 'withdrawal';
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoanMovementFormInput, unknown, LoanMovementFormValues>({
    resolver: zodResolver(loanMovementFormSchema),
    defaultValues: toFormValues(loan),
  });

  useEffect(() => {
    if (target) reset(toFormValues(target.loan));
  }, [target, reset]);

  const options = withAccount(accounts, loan?.account);
  const flexi = loan?.flexi;
  const quick = flexi ? (withdrawing ? flexi.available : flexi.used) : 0;

  const close = () => {
    if (isSubmitting) return;
    setServerError(null);
    onClose();
  };

  const onSubmit = handleSubmit(async ({ note, accountId, ...values }) => {
    if (!target) return;
    setServerError(null);
    // No accounts offered: leave it out, so the loan's own account is used.
    const account = accounts.length ? { accountId: accountId || null } : {};
    const input = { ...values, ...account, note: note || null };
    try {
      const updated = withdrawing
        ? await loanService.withdraw(target.loan.id, input)
        : await loanService.repay(target.loan.id, input);
      onDone(updated, target.kind, values.amount);
    } catch (error) {
      const details =
        error instanceof HttpError
          ? (error.body as { details?: Partial<Record<'amount' | 'date', string[]>> } | null)?.details
          : undefined;
      if (details?.amount || details?.date) {
        if (details.amount) setError('amount', { message: details.amount[0] });
        if (details.date) setError('date', { message: details.date[0] });
      } else {
        setServerError(getErrorMessage(error));
      }
    }
  });

  return (
    <Dialog open={!!target} onClose={close} maxWidth="xs" fullWidth>
      <form onSubmit={onSubmit} noValidate>
        <DialogTitle>{withdrawing ? 'Withdraw' : 'Repay'}</DialogTitle>
        <DialogContent>
          {loan && flexi && (
            <DialogContentText sx={{ mb: 2 }}>
              <strong>{loan.name}</strong>:{' '}
              {withdrawing
                ? `${formatCurrency(flexi.available)} available of the ${formatCurrency(flexi.limit)} limit.`
                : `${formatCurrency(flexi.used)} owed. A repayment lowers it; it isn’t counted as spending.`}
            </DialogContentText>
          )}
          <Stack spacing={2}>
            {serverError && <Alert severity="error">{serverError}</Alert>}
            <Stack direction="row" spacing={2}>
              <TextField
                label="Amount"
                placeholder="0.00"
                autoFocus
                {...register('amount')}
                error={!!errors.amount}
                helperText={errors.amount?.message}
                sx={{ flex: 1 }}
                slotProps={{
                  input: { startAdornment: <InputAdornment position="start">{currencySymbol()}</InputAdornment> },
                  inputLabel: { shrink: true },
                  htmlInput: { inputMode: 'decimal', autoComplete: 'off' },
                }}
              />
              <TextField
                label="Date"
                type="date"
                {...register('date')}
                error={!!errors.date}
                helperText={errors.date?.message}
                sx={{ flex: 1 }}
                slotProps={{ inputLabel: { shrink: true } }}
              />
            </Stack>
            {quick > 0 && (
              <Chip
                size="small"
                variant="outlined"
                label={`${withdrawing ? 'All available' : 'Repay all'}: ${formatCurrency(quick)}`}
                onClick={() => setValue('amount', money(quick), { shouldValidate: true })}
                sx={{ alignSelf: 'flex-start' }}
              />
            )}
            {options.length > 0 && (
              <Controller
                name="accountId"
                control={control}
                render={({ field: { ref, ...field } }) => (
                  <AccountSelect
                    label={withdrawing ? 'Into' : 'Paid from'}
                    {...field}
                    inputRef={ref}
                    options={options}
                    helperText={withdrawing ? 'Its balance goes up' : 'Its balance goes down'}
                  />
                )}
              />
            )}
            <TextField
              label="Note (optional)"
              placeholder={withdrawing ? 'e.g. For the car down payment' : 'e.g. Bonus, part-prepayment'}
              {...register('note')}
              error={!!errors.note}
              helperText={errors.note?.message}
              slotProps={{ inputLabel: { shrink: true } }}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={close} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" loading={isSubmitting}>
            {withdrawing ? 'Withdraw' : 'Repay'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
