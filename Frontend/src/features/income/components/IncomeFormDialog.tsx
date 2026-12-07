import { useEffect, useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import InputAdornment from '@mui/material/InputAdornment';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import { AccountSelect, withAccount, type AccountOption } from '@/shared/components/AccountSelect';
import { currencySymbol } from '@/shared/utils/formatCurrency';
import { getErrorMessage } from '@/shared/utils/getErrorMessage';
import { INCOME_SOURCES, SOURCE_IDS } from '../constants/sources';
import { incomeFormSchema, type IncomeFormInput, type IncomeFormValues } from '../schemas/income.schemas';
import { incomeService } from '../services/incomeService';
import type { Income, IncomeInput } from '../types/income.types';
import { IncomeSourceAvatar } from './IncomeSourceAvatar';

const money = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2));

/** Editing or "Add again": its values. New: every field empty, showing a placeholder. */
const toFormValues = (income: Income | null | undefined, preset: IncomeInput | null | undefined): IncomeFormInput => {
  if (income || preset) {
    const from = income ?? preset!;
    return {
      title: from.title,
      amount: money(from.amount),
      source: from.source,
      date: from.date,
      accountId: income ? (income.account?.id ?? '') : (preset!.accountId ?? ''),
      note: from.note ?? '',
    };
  }
  return { title: '', amount: '', source: '', date: '', accountId: '', note: '' };
};

const SOURCE_LABELS = new Set(SOURCE_IDS.map((s) => INCOME_SOURCES[s].label));
const NO_ACCOUNTS: AccountOption[] = [];

interface IncomeFormDialogProps {
  open: boolean;
  /** Edit this one; add a new one when omitted. */
  income?: Income | null;
  /** A new one filled in from this ("Add again"). */
  preset?: IncomeInput | null;
  /** Accounts it can go into (open ones). None: the field is hidden. */
  accounts?: AccountOption[];
  onClose: () => void;
  onSaved: (income: Income) => void;
}

/** Add or edit income. */
export function IncomeFormDialog({
  open,
  income,
  preset,
  accounts = NO_ACCOUNTS,
  onClose,
  onSaved,
}: IncomeFormDialogProps) {
  const isEdit = !!income;
  const fullScreen = useMediaQuery(useTheme().breakpoints.down('sm'));
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    reset,
    getValues,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<IncomeFormInput, unknown, IncomeFormValues>({
    resolver: zodResolver(incomeFormSchema),
    defaultValues: toFormValues(income, preset),
  });

  useEffect(() => {
    if (open) reset(toFormValues(income, preset));
  }, [open, income, preset, reset]);

  const accountOptions = useMemo(() => withAccount(accounts, income?.account), [accounts, income]);

  const close = () => {
    if (isSubmitting) return;
    setServerError(null);
    onClose();
  };

  const onSubmit = handleSubmit(async ({ note, accountId, ...values }) => {
    setServerError(null);
    const input = { ...values, accountId: accountId || null, note: note || null };
    try {
      const saved = income ? await incomeService.update(income.id, input) : await incomeService.create(input);
      onSaved(saved);
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  });

  return (
    <Dialog open={open} onClose={close} fullScreen={fullScreen} maxWidth="xs" fullWidth>
      <form onSubmit={onSubmit} noValidate>
        <DialogTitle>{isEdit ? 'Edit income' : 'Add income'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {serverError && <Alert severity="error">{serverError}</Alert>}
            <Controller
              name="source"
              control={control}
              render={({ field }) => (
                <TextField
                  select
                  label="Source"
                  {...field}
                  error={!!errors.source}
                  helperText={errors.source?.message}
                  onChange={(e) => {
                    // A title that is just the old source's name follows the new source.
                    const title = getValues('title').trim();
                    if (!title || SOURCE_LABELS.has(title)) {
                      setValue('title', INCOME_SOURCES[e.target.value as keyof typeof INCOME_SOURCES].label);
                    }
                    field.onChange(e);
                  }}
                  slotProps={{
                    select: {
                      displayEmpty: true,
                      renderValue: (id) =>
                        INCOME_SOURCES[id as keyof typeof INCOME_SOURCES]?.label ?? (
                          <Box sx={{ color: 'text.disabled' }}>Choose where it came from</Box>
                        ),
                      MenuProps: { slotProps: { paper: { sx: { maxHeight: 360 } } } },
                    },
                    inputLabel: { shrink: true },
                  }}
                >
                  {SOURCE_IDS.map((source) => (
                    <MenuItem key={source} value={source} sx={{ gap: 1.5 }}>
                      <IncomeSourceAvatar source={source} size={28} />
                      {INCOME_SOURCES[source].label}
                    </MenuItem>
                  ))}
                </TextField>
              )}
            />
            <TextField
              label="Title"
              placeholder="e.g. November salary"
              {...register('title')}
              error={!!errors.title}
              helperText={errors.title?.message}
              slotProps={{ inputLabel: { shrink: true } }}
            />
            <Stack direction="row" spacing={2}>
              <TextField
                label="Amount"
                placeholder="0.00"
                autoFocus={!isEdit}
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
                label="Date"
                type="date"
                {...register('date')}
                error={!!errors.date}
                helperText={errors.date?.message}
                sx={{ flex: 1 }}
                slotProps={{ inputLabel: { shrink: true } }}
              />
            </Stack>
            {accountOptions.length > 0 && (
              <Controller
                name="accountId"
                control={control}
                render={({ field: { ref, ...field } }) => (
                  <AccountSelect
                    label="Received in (optional)"
                    {...field}
                    inputRef={ref}
                    options={accountOptions}
                    placeholder="Choose an account"
                    helperText="Its balance goes up (on a card: what you owe goes down)"
                  />
                )}
              />
            )}
            <TextField
              label="Note (optional)"
              placeholder="Anything to remember about it"
              multiline
              minRows={2}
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
            {isEdit ? 'Save changes' : 'Add income'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
