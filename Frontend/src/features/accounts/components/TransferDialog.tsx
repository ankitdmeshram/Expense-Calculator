import { useEffect, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import ListItemText from '@mui/material/ListItemText';
import ListSubheader from '@mui/material/ListSubheader';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import SwapVert from '@mui/icons-material/SwapVert';
import { HttpError } from '@/services/http/httpClient';
import { todayISO } from '@/shared/utils/dates';
import { currencySymbol, formatCurrency } from '@/shared/utils/formatCurrency';
import { getErrorMessage } from '@/shared/utils/getErrorMessage';
import { transferFormSchema, type TransferFormInput, type TransferFormValues } from '../schemas/account.schemas';
import { transferService } from '../services/transferService';
import type { Account, Transfer } from '../types/account.types';
import { ACCOUNT_TYPES, moneyText } from '../utils/accounts';
import { AccountAvatar } from './AccountAvatar';

/** What a "Move money" dialog starts with, e.g. "Pay card bill": to the card, its outstanding. */
export interface TransferPreset {
  title?: string;
  fromAccountId?: string;
  toAccountId?: string;
  amount?: number;
  note?: string;
}

const toFormValues = (transfer: Transfer | null | undefined, preset: TransferPreset | undefined): TransferFormInput =>
  transfer
    ? {
        fromAccountId: transfer.from.id,
        toAccountId: transfer.to.id,
        amount: moneyText(transfer.amount),
        date: transfer.date,
        note: transfer.note ?? '',
      }
    : {
        fromAccountId: preset?.fromAccountId ?? '',
        toAccountId: preset?.toAccountId ?? '',
        amount: preset?.amount ? moneyText(preset.amount) : '',
        date: todayISO(),
        note: preset?.note ?? '',
      };

/** What a transfer does to the account it goes to, in words. */
const effectOnTo = (account: Account | undefined) =>
  !account
    ? ' '
    : account.kind === 'liability'
      ? `What you owe on ${account.name} goes down`
      : `${account.name}’s balance goes up`;

interface TransferDialogProps {
  open: boolean;
  /** Accounts to move money between (open ones; an edited transfer's archived account is added). */
  accounts: Account[];
  /** Edit this one; a new transfer when omitted. */
  transfer?: Transfer | null;
  preset?: TransferPreset;
  onClose: () => void;
  onSaved: (transfer: Transfer) => void;
}

/**
 * Move money between your own accounts: pay a card bill, withdraw cash, put money in a deposit. It's not
 * spending, so it's not an expense: one account goes down, the other up (a card: what you owe goes down).
 */
export function TransferDialog({ open, accounts, transfer, preset, onClose, onSaved }: TransferDialogProps) {
  const fullScreen = useMediaQuery(useTheme().breakpoints.down('sm'));
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    reset,
    getValues,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<TransferFormInput, unknown, TransferFormValues>({
    resolver: zodResolver(transferFormSchema),
    defaultValues: toFormValues(transfer, preset),
  });

  useEffect(() => {
    if (open) reset(toFormValues(transfer, preset));
  }, [open, transfer, preset, reset]);

  const [fromId, toId] = useWatch({ control, name: ['fromAccountId', 'toAccountId'] });
  const byId = (id: string) => accounts.find((a) => a.id === id);

  const close = () => {
    if (isSubmitting) return;
    setServerError(null);
    onClose();
  };

  const swap = () => {
    const { fromAccountId, toAccountId } = getValues();
    setValue('fromAccountId', toAccountId);
    setValue('toAccountId', fromAccountId);
  };

  const onSubmit = handleSubmit(async ({ note, ...values }) => {
    setServerError(null);
    const input = { ...values, note: note || null };
    try {
      onSaved(transfer ? await transferService.update(transfer.id, input) : await transferService.create(input));
    } catch (error) {
      const details =
        error instanceof HttpError
          ? (error.body as { details?: Partial<Record<keyof TransferFormInput, string[]>> } | null)?.details
          : undefined;
      if (details?.fromAccountId || details?.toAccountId) {
        if (details.fromAccountId) setError('fromAccountId', { message: details.fromAccountId[0] });
        if (details.toAccountId) setError('toAccountId', { message: details.toAccountId[0] });
      } else {
        setServerError(getErrorMessage(error));
      }
    }
  });

  const accountSelect = (name: 'fromAccountId' | 'toAccountId', label: string, helper: string) => (
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <TextField
          select
          label={label}
          {...field}
          error={!!errors[name]}
          helperText={errors[name]?.message ?? helper}
          sx={{ flex: 1 }}
          slotProps={{
            select: {
              renderValue: (id) => byId(id as string)?.name ?? '',
              MenuProps: { slotProps: { paper: { sx: { maxHeight: 400 } } } },
            },
          }}
        >
          {(['asset', 'liability'] as const).flatMap((kind) => {
            const list = accounts.filter((a) => a.kind === kind);
            if (!list.length) return [];
            return [
              <ListSubheader key={kind}>{kind === 'asset' ? 'What you own' : 'What you owe'}</ListSubheader>,
              ...list.map((a) => (
                <MenuItem key={a.id} value={a.id} sx={{ gap: 1.5 }}>
                  <AccountAvatar type={a.type} size={28} />
                  <ListItemText
                    primary={a.name}
                    secondary={[
                      ACCOUNT_TYPES[a.type].label,
                      a.liveBalance === null
                        ? null
                        : `${a.kind === 'liability' ? 'owed ' : ''}${formatCurrency(a.liveBalance)}`,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                    sx={{ my: 0 }}
                  />
                </MenuItem>
              )),
            ];
          })}
        </TextField>
      )}
    />
  );

  const from = byId(fromId);

  return (
    <Dialog open={open} onClose={close} fullScreen={fullScreen} maxWidth="xs" fullWidth>
      <form onSubmit={onSubmit} noValidate>
        <DialogTitle>{transfer ? 'Edit transfer' : (preset?.title ?? 'Move money')}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {serverError && <Alert severity="error">{serverError}</Alert>}
            {accounts.length < 2 ? (
              <Alert severity="info">Add at least two accounts to move money between them.</Alert>
            ) : (
              <>
                {accountSelect(
                  'fromAccountId',
                  'From',
                  from
                    ? from.kind === 'liability'
                      ? `What you owe on ${from.name} goes up`
                      : `${from.name}’s balance goes down`
                    : ' ',
                )}
                <Box sx={{ display: 'flex', justifyContent: 'center', my: -1.5 }}>
                  <Tooltip title="Swap">
                    <IconButton size="small" onClick={swap} aria-label="Swap from and to">
                      <SwapVert fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </Box>
                {accountSelect('toAccountId', 'To', effectOnTo(byId(toId)))}
                <Stack direction="row" spacing={2}>
                  <TextField
                    label="Amount"
                    placeholder="0"
                    {...register('amount')}
                    error={!!errors.amount}
                    helperText={errors.amount?.message}
                    sx={{ flex: 3 }}
                    slotProps={{
                      input: {
                        startAdornment: <InputAdornment position="start">{currencySymbol()}</InputAdornment>,
                      },
                      htmlInput: { inputMode: 'decimal', autoComplete: 'off' },
                    }}
                  />
                  <TextField
                    label="Date"
                    type="date"
                    {...register('date')}
                    error={!!errors.date}
                    helperText={errors.date?.message}
                    sx={{ flex: 2 }}
                    slotProps={{ inputLabel: { shrink: true } }}
                  />
                </Stack>
                <TextField
                  label="Note (optional)"
                  placeholder="e.g. Amex bill for November"
                  {...register('note')}
                  error={!!errors.note}
                  helperText={errors.note?.message}
                />
                <Typography variant="caption" color="text.secondary">
                  Moving money between your accounts isn’t spending, so it isn’t added to your expenses.
                </Typography>
              </>
            )}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={close} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" loading={isSubmitting} disabled={accounts.length < 2}>
            {transfer ? 'Save changes' : 'Move money'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
