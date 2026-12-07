import { useEffect, useState } from 'react';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Divider from '@mui/material/Divider';
import InputAdornment from '@mui/material/InputAdornment';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import { todayISO } from '@/shared/utils/dates';
import { currencySymbol, formatCurrency } from '@/shared/utils/formatCurrency';
import { formatDate } from '@/shared/utils/formatDate';
import { getErrorMessage } from '@/shared/utils/getErrorMessage';
import { balancesFormSchema, type BalancesFormInput, type BalancesFormValues } from '../schemas/account.schemas';
import { accountService } from '../services/accountService';
import type { Account } from '../types/account.types';
import { ACCOUNT_TYPES, moneyText } from '../utils/accounts';
import { AccountAvatar } from './AccountAvatar';

const toFormValues = (accounts: Account[]): BalancesFormInput => ({
  asOf: todayISO(),
  // Prefilled with the latest balance: change only what changed.
  entries: accounts.map((a) => ({ accountId: a.id, balance: a.balance === null ? '' : moneyText(a.balance) })),
});

/** The typed balance as a number, or null while it isn't one. */
const parse = (text: string | undefined) => {
  const v = text?.trim().replace(/,/g, '');
  return v && /^-?\d+(\.\d{1,2})?$/.test(v) ? Number(v) : null;
};

interface UpdateBalancesDialogProps {
  open: boolean;
  /** The accounts to update: every open account, or just one. */
  accounts: Account[];
  onClose: () => void;
  onSaved: (count: number) => void;
}

/**
 * Enter balances on one day, for every account at once (the monthly routine) or for one. Each field starts
 * at the latest balance; saving records every filled field on that day, so unchanged accounts are marked
 * up to date too.
 */
export function UpdateBalancesDialog({ open, accounts, onClose, onSaved }: UpdateBalancesDialogProps) {
  const fullScreen = useMediaQuery(useTheme().breakpoints.down('sm'));
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<BalancesFormInput, unknown, BalancesFormValues>({
    resolver: zodResolver(balancesFormSchema),
    defaultValues: toFormValues(accounts),
  });
  const { fields } = useFieldArray({ control, name: 'entries' });
  const typed = useWatch({ control, name: 'entries' });

  useEffect(() => {
    if (open) reset(toFormValues(accounts));
  }, [open, accounts, reset]);

  const close = () => {
    if (isSubmitting) return;
    setServerError(null);
    onClose();
  };

  const onSubmit = handleSubmit(async ({ asOf, entries }) => {
    setServerError(null);
    const filled = entries.flatMap((e) => (e.balance === null ? [] : [{ accountId: e.accountId, balance: e.balance }]));
    if (!filled.length) {
      setServerError('Enter at least one balance.');
      return;
    }
    try {
      await accountService.saveBalances({ asOf, entries: filled });
      onSaved(filled.length);
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  });

  const single = accounts.length === 1 ? accounts[0] : null;
  const changed = fields.filter((_, i) => {
    const account = accounts[i];
    const value = parse(typed?.[i]?.balance);
    return account && value !== null && value !== account.balance;
  }).length;

  return (
    <Dialog open={open} onClose={close} fullScreen={fullScreen} maxWidth="sm" fullWidth>
      <form onSubmit={onSubmit} noValidate>
        <DialogTitle>{single ? `Update ${single.name}` : 'Update balances'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {serverError && <Alert severity="error">{serverError}</Alert>}
            <TextField
              label="Balances as of"
              type="date"
              {...register('asOf')}
              error={!!errors.asOf}
              helperText={errors.asOf?.message}
              slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: todayISO() } }}
              sx={{ maxWidth: { sm: 240 } }}
            />
            {!single && (
              <Typography variant="body2" color="text.secondary">
                Each one starts at its latest balance: change the ones that changed. All are saved as of this date, so
                unchanged ones count as up to date.
              </Typography>
            )}
            <Stack divider={<Divider flexItem />} spacing={1.5}>
              {fields.map((field, i) => {
                const account = accounts[i];
                if (!account) return null;
                const owed = account.kind === 'liability';
                const value = parse(typed?.[i]?.balance);
                const diff =
                  value !== null && account.balance !== null ? Math.round((value - account.balance) * 100) / 100 : 0;
                const error = errors.entries?.[i]?.balance?.message;
                return (
                  <Stack
                    key={field.id}
                    direction={{ xs: 'column', sm: 'row' }}
                    spacing={{ xs: 1, sm: 2 }}
                    sx={{ alignItems: { sm: 'center' } }}
                  >
                    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', flex: 1, minWidth: 0 }}>
                      <AccountAvatar type={account.type} size={36} />
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
                          {account.name}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" component="div" noWrap>
                          {account.balanceDate
                            ? `${formatCurrency(account.balance ?? 0)} on ${formatDate(account.balanceDate)}`
                            : ACCOUNT_TYPES[account.type].label}
                        </Typography>
                      </Box>
                    </Stack>
                    <TextField
                      size="small"
                      label={owed ? 'Owed' : 'Balance'}
                      {...register(`entries.${i}.balance`)}
                      error={!!error}
                      helperText={
                        error ??
                        (diff ? `${diff > 0 ? '+' : '−'}${formatCurrency(Math.abs(diff))} since last time` : ' ')
                      }
                      sx={{ width: { sm: 220 }, flexShrink: 0 }}
                      slotProps={{
                        input: {
                          startAdornment: <InputAdornment position="start">{currencySymbol()}</InputAdornment>,
                        },
                        htmlInput: {
                          inputMode: 'decimal',
                          autoComplete: 'off',
                          'aria-label': `${account.name} balance`,
                        },
                        formHelperText: { sx: { color: diff && !error ? 'text.primary' : undefined } },
                      }}
                    />
                  </Stack>
                );
              })}
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          {!single && (
            <Typography variant="caption" color="text.secondary" sx={{ mr: 'auto' }}>
              {changed ? `${changed} changed` : 'Nothing changed yet'}
            </Typography>
          )}
          <Button onClick={close} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" loading={isSubmitting}>
            Save
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
