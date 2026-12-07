import { useEffect, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import FormControlLabel from '@mui/material/FormControlLabel';
import InputAdornment from '@mui/material/InputAdornment';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import ListSubheader from '@mui/material/ListSubheader';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import { HttpError } from '@/services/http/httpClient';
import { todayISO } from '@/shared/utils/dates';
import { currencySymbol } from '@/shared/utils/formatCurrency';
import { getErrorMessage } from '@/shared/utils/getErrorMessage';
import { accountFormSchema, type AccountFormInput, type AccountFormValues } from '../schemas/account.schemas';
import { accountService } from '../services/accountService';
import type { Account, AccountType } from '../types/account.types';
import { ACCOUNT_TYPE_KEYS, ACCOUNT_TYPES } from '../utils/accounts';

const toFormValues = (account?: Account | null): AccountFormInput =>
  account
    ? {
        name: account.name,
        type: account.type,
        institution: account.institution ?? '',
        includeInNetWorth: account.includeInNetWorth,
        note: account.note ?? '',
        balance: '',
        balanceDate: todayISO(),
      }
    : {
        name: '',
        type: 'bank',
        institution: '',
        includeInNetWorth: true,
        note: '',
        balance: '',
        balanceDate: todayISO(),
      };

/** What "balance" means for each side, under the field. */
const balanceHint = (type: AccountType) =>
  ACCOUNT_TYPES[type].kind === 'liability'
    ? 'What you owe on it now, e.g. the card’s outstanding'
    : type === 'investment' || type === 'gold' || type === 'property'
      ? 'What it’s worth now'
      : 'Negative if overdrawn';

const typeMenu = (kind: 'asset' | 'liability') =>
  ACCOUNT_TYPE_KEYS.filter((k) => ACCOUNT_TYPES[k].kind === kind).map((key) => {
    const { label, hint, icon: Icon, color } = ACCOUNT_TYPES[key];
    return (
      <MenuItem key={key} value={key}>
        <ListItemIcon sx={{ minWidth: 36, color }}>
          <Icon fontSize="small" />
        </ListItemIcon>
        <ListItemText primary={label} secondary={hint} sx={{ my: 0 }} />
      </MenuItem>
    );
  });

interface AccountFormDialogProps {
  open: boolean;
  /** Edit this one; add a new one when omitted. */
  account?: Account | null;
  onClose: () => void;
  onSaved: (account: Account) => void;
}

/** Add an account (with its balance now) or edit one. Balances of an existing account are updated separately. */
export function AccountFormDialog({ open, account, onClose, onSaved }: AccountFormDialogProps) {
  const isEdit = !!account;
  const fullScreen = useMediaQuery(useTheme().breakpoints.down('sm'));
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<AccountFormInput, unknown, AccountFormValues>({
    resolver: zodResolver(accountFormSchema(!isEdit)),
    defaultValues: toFormValues(account),
  });

  useEffect(() => {
    if (open) reset(toFormValues(account));
  }, [open, account, reset]);

  const type = useWatch({ control, name: 'type' });

  const close = () => {
    if (isSubmitting) return;
    setServerError(null);
    onClose();
  };

  const onSubmit = handleSubmit(async ({ balance, balanceDate, institution, note, ...values }) => {
    setServerError(null);
    const input = { ...values, institution: institution || null, note: note || null };
    try {
      const saved = account
        ? await accountService.update(account.id, input)
        : await accountService.create({ ...input, balance: balance!, balanceDate });
      onSaved(saved);
    } catch (error) {
      const details =
        error instanceof HttpError
          ? (error.body as { details?: Partial<Record<keyof AccountFormInput, string[]>> } | null)?.details
          : undefined;
      const fields = details ? (Object.keys(details) as (keyof AccountFormInput)[]) : [];
      if (fields.length && fields.every((f) => f in toFormValues())) {
        fields.forEach((f) => setError(f, { message: details![f]![0] }));
      } else if (error instanceof HttpError && error.status === 409) {
        setError('name', { message: getErrorMessage(error) });
      } else {
        setServerError(getErrorMessage(error));
      }
    }
  });

  return (
    <Dialog open={open} onClose={close} fullScreen={fullScreen} maxWidth="sm" fullWidth>
      <form onSubmit={onSubmit} noValidate>
        <DialogTitle>{isEdit ? 'Edit account' : 'Add account'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {serverError && <Alert severity="error">{serverError}</Alert>}
            <Controller
              name="type"
              control={control}
              render={({ field }) => (
                <TextField
                  select
                  label="Type"
                  {...field}
                  slotProps={{
                    select: {
                      renderValue: (value) => ACCOUNT_TYPES[value as AccountType].label,
                      MenuProps: { slotProps: { paper: { sx: { maxHeight: 420 } } } },
                    },
                  }}
                >
                  <ListSubheader>What you own</ListSubheader>
                  {typeMenu('asset')}
                  <ListSubheader>What you owe</ListSubheader>
                  {typeMenu('liability')}
                </TextField>
              )}
            />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                label="Name"
                placeholder="e.g. HDFC Savings, Amex card, PPF"
                autoFocus={!isEdit}
                {...register('name')}
                error={!!errors.name}
                helperText={errors.name?.message}
                sx={{ flex: 1 }}
              />
              <TextField
                label="Bank or institution (optional)"
                placeholder="e.g. HDFC Bank, Zerodha"
                {...register('institution')}
                error={!!errors.institution}
                helperText={errors.institution?.message}
                sx={{ flex: 1 }}
              />
            </Stack>
            {!isEdit && (
              <Stack direction="row" spacing={2}>
                <TextField
                  label={ACCOUNT_TYPES[type].kind === 'liability' ? 'Amount owed' : 'Balance'}
                  placeholder="0"
                  {...register('balance')}
                  error={!!errors.balance}
                  helperText={errors.balance?.message ?? balanceHint(type)}
                  sx={{ flex: 3 }}
                  slotProps={{
                    input: { startAdornment: <InputAdornment position="start">{currencySymbol()}</InputAdornment> },
                    htmlInput: { inputMode: 'decimal', autoComplete: 'off' },
                  }}
                />
                <TextField
                  label="As of"
                  type="date"
                  {...register('balanceDate')}
                  error={!!errors.balanceDate}
                  helperText={errors.balanceDate?.message}
                  sx={{ flex: 2 }}
                  slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: todayISO() } }}
                />
              </Stack>
            )}
            <Controller
              name="includeInNetWorth"
              control={control}
              render={({ field }) => (
                <FormControlLabel
                  control={<Switch checked={field.value} onChange={(e) => field.onChange(e.target.checked)} />}
                  label="Count it in net worth"
                  slotProps={{ typography: { variant: 'body2' } }}
                />
              )}
            />
            <TextField
              label="Note (optional)"
              placeholder="e.g. Salary account, ending 4821"
              multiline
              minRows={2}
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
            {isEdit ? 'Save changes' : 'Add account'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
