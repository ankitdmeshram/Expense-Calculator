import { useEffect, useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Alert from '@mui/material/Alert';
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
import { CategoryAvatar, type CategoryRef } from '@/features/categories';
import { AccountSelect, withAccount, type AccountOption } from '@/shared/components/AccountSelect';
import { todayISO } from '@/shared/utils/dates';
import { currencySymbol } from '@/shared/utils/formatCurrency';
import { getErrorMessage } from '@/shared/utils/getErrorMessage';
import {
  subscriptionFormSchema,
  type SubscriptionFormInput,
  type SubscriptionFormValues,
} from '../schemas/subscription.schemas';
import { subscriptionService } from '../services/subscriptionService';
import type { Subscription } from '../types/subscription.types';
import { INTERVAL_OPTIONS, intervalLabel } from '@/shared/utils/intervals';

/** Built-in "Subscriptions" category: the default for new ones. */
const DEFAULT_CATEGORY_ID = 'subscriptions';

const toFormValues = (s?: Subscription | null): SubscriptionFormInput =>
  s
    ? {
        name: s.name,
        amount: Number.isInteger(s.amount) ? String(s.amount) : s.amount.toFixed(2),
        categoryId: s.category.id,
        intervalMonths: String(s.intervalMonths),
        nextDueDate: s.nextDueDate,
        accountId: s.account?.id ?? '',
        note: s.note ?? '',
      }
    : {
        name: '',
        amount: '',
        categoryId: DEFAULT_CATEGORY_ID,
        intervalMonths: '1',
        nextDueDate: todayISO(),
        accountId: '',
        note: '',
      };

interface SubscriptionFormDialogProps {
  open: boolean;
  /** Edit this one; add a new one when omitted. */
  subscription?: Subscription | null;
  categories: CategoryRef[];
  /** Accounts it can be paid from (open ones). None: the field is hidden. */
  accounts?: AccountOption[];
  onClose: () => void;
  onSaved: (subscription: Subscription) => void;
}

const NO_ACCOUNTS: AccountOption[] = [];

/** Add or edit a subscription. */
export function SubscriptionFormDialog({
  open,
  subscription,
  categories,
  accounts = NO_ACCOUNTS,
  onClose,
  onSaved,
}: SubscriptionFormDialogProps) {
  const isEdit = !!subscription;
  const fullScreen = useMediaQuery(useTheme().breakpoints.down('sm'));
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<SubscriptionFormInput, unknown, SubscriptionFormValues>({
    resolver: zodResolver(subscriptionFormSchema),
    defaultValues: toFormValues(subscription),
  });

  useEffect(() => {
    if (open) reset(toFormValues(subscription));
  }, [open, subscription, reset]);

  // Keep the current category selectable even if the list hasn't loaded it.
  const options = useMemo(() => {
    const extra = subscription?.category;
    return extra && !categories.some((c) => c.id === extra.id) ? [...categories, extra] : categories;
  }, [categories, subscription]);

  const accountOptions = useMemo(() => withAccount(accounts, subscription?.account), [accounts, subscription]);

  // An odd interval (e.g. 5 months, set through the API) still shows in the menu.
  const intervals = useMemo(() => {
    const months = subscription?.intervalMonths;
    return months && !INTERVAL_OPTIONS.some((o) => o.months === months)
      ? [...INTERVAL_OPTIONS, { months, label: intervalLabel(months) }].sort((a, b) => a.months - b.months)
      : INTERVAL_OPTIONS;
  }, [subscription]);

  const close = () => {
    if (isSubmitting) return;
    setServerError(null);
    onClose();
  };

  const onSubmit = handleSubmit(async ({ note, accountId, ...values }) => {
    setServerError(null);
    const input = { ...values, accountId: accountId || null, note: note || null };
    try {
      const saved = subscription
        ? await subscriptionService.update(subscription.id, input)
        : await subscriptionService.create(input);
      onSaved(saved);
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  });

  return (
    <Dialog open={open} onClose={close} fullScreen={fullScreen} maxWidth="xs" fullWidth>
      <form onSubmit={onSubmit} noValidate>
        <DialogTitle>{isEdit ? 'Edit subscription' : 'Add subscription'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {serverError && <Alert severity="error">{serverError}</Alert>}
            <TextField
              label="Name"
              placeholder="e.g. Netflix, Gym, Health insurance"
              autoFocus
              {...register('name')}
              error={!!errors.name}
              helperText={errors.name?.message}
            />
            <Stack direction="row" spacing={2}>
              <TextField
                label="Amount"
                placeholder="0.00"
                {...register('amount')}
                error={!!errors.amount}
                helperText={errors.amount?.message}
                sx={{ flex: 1 }}
                slotProps={{
                  input: { startAdornment: <InputAdornment position="start">{currencySymbol()}</InputAdornment> },
                  htmlInput: { inputMode: 'decimal', autoComplete: 'off' },
                }}
              />
              <Controller
                name="intervalMonths"
                control={control}
                render={({ field }) => (
                  <TextField select label="Billed" {...field} sx={{ flex: 1 }}>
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
              label="Next bill"
              type="date"
              {...register('nextDueDate')}
              error={!!errors.nextDueDate}
              helperText={
                errors.nextDueDate?.message ??
                (isEdit
                  ? 'Changing it (or how often it’s billed) restarts the schedule from this date'
                  : 'It will bill on this day of the month')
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
                  helperText={errors.categoryId?.message ?? 'Its payments are recorded as expenses in this category'}
                  slotProps={{
                    select: {
                      renderValue: (id) => options.find((c) => c.id === id)?.name ?? '',
                      MenuProps: { slotProps: { paper: { sx: { maxHeight: 360 } } } },
                    },
                  }}
                >
                  {options.map((category) => (
                    <MenuItem key={category.id} value={category.id} sx={{ gap: 1.5 }}>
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
              placeholder="e.g. Family plan, renews via card ending 1234"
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
            {isEdit ? 'Save changes' : 'Add subscription'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
