import { useEffect, useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Divider from '@mui/material/Divider';
import InputAdornment from '@mui/material/InputAdornment';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import AddIcon from '@mui/icons-material/Add';
import { CategoryAvatar, CategoryFormDialog, type Category, type CategoryRef } from '@/features/categories';
import { AccountSelect, withAccount } from '@/shared/components/AccountSelect';
import { todayISO } from '@/shared/utils/dates';
import { currencySymbol } from '@/shared/utils/formatCurrency';
import { getErrorMessage } from '@/shared/utils/getErrorMessage';
import { expenseFormSchema, type ExpenseFormInput, type ExpenseFormValues } from '../schemas/expense.schemas';
import { expenseService } from '../services/expenseService';
import type { AccountOption, Expense } from '../types/expense.types';

interface ExpenseFormDialogProps {
  open: boolean;
  /** The expense to edit; leave out (or null) to add a new one. */
  expense?: Expense | null;
  /** Categories to pick from (built-in + the user's own). */
  categories: Category[];
  /** Called after a category is created from inside this form, so the caller can reload its list. */
  onCategoryCreated?: (category: Category) => void;
  /** Accounts it can be paid from (open ones). None: the "Paid from" field is hidden. */
  accounts?: AccountOption[];
  onClose: () => void;
  onSaved: (expense: Expense) => void;
}

/** Built-in category preselected for a new expense. */
const DEFAULT_CATEGORY_ID = 'food';
/** Select value of the "New category…" item; never a real id (ids are lowercase letters, digits, dashes). */
const NEW_CATEGORY = '__new__';

/** A new expense starts with the account the last one was paid from. */
const LAST_ACCOUNT_KEY = 'ea.expense.lastAccountId';
const lastAccount = () => localStorage.getItem(LAST_ACCOUNT_KEY) ?? '';

const toFormValues = (expense: Expense | null | undefined, accounts: AccountOption[]): ExpenseFormInput =>
  expense
    ? {
        title: expense.title,
        amount: Number.isInteger(expense.amount) ? String(expense.amount) : expense.amount.toFixed(2),
        categoryId: expense.category.id,
        date: expense.date,
        note: expense.note ?? '',
        accountId: expense.account?.id ?? '',
      }
    : {
        title: '',
        amount: '',
        categoryId: DEFAULT_CATEGORY_ID,
        date: todayISO(),
        note: '',
        accountId: accounts.some((a) => a.id === lastAccount()) ? lastAccount() : '',
      };

const NO_ACCOUNTS: AccountOption[] = [];

/** Add or edit an expense: one form, so both always follow the same rules. */
export function ExpenseFormDialog({
  open,
  expense,
  categories,
  onCategoryCreated,
  accounts = NO_ACCOUNTS,
  onClose,
  onSaved,
}: ExpenseFormDialogProps) {
  const isEdit = !!expense;
  const [creatingCategory, setCreatingCategory] = useState(false);
  const [justCreated, setJustCreated] = useState<CategoryRef | null>(null);
  const fullScreen = useMediaQuery(useTheme().breakpoints.down('sm'));
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ExpenseFormInput, unknown, ExpenseFormValues>({
    resolver: zodResolver(expenseFormSchema),
    defaultValues: toFormValues(expense, accounts),
  });

  // Fill the form each time the dialog opens (empty for add, the expense's values for edit).
  useEffect(() => {
    if (open) reset(toFormValues(expense, accounts));
  }, [open, expense, accounts, reset]);

  // An edited expense may be paid from an account no longer offered (archived): keep it in the list.
  const accountOptions = useMemo(() => withAccount(accounts, expense?.account), [accounts, expense]);

  // The list may not include a category yet (just created, still reloading): add it so the select can show it.
  const options = useMemo(() => {
    const list: CategoryRef[] = [...categories];
    for (const extra of [justCreated, expense?.category]) {
      if (extra && !list.some((c) => c.id === extra.id)) list.push(extra);
    }
    return list;
  }, [categories, justCreated, expense]);

  const close = () => {
    if (isSubmitting) return;
    setServerError(null);
    onClose();
  };

  const onSubmit = handleSubmit(async ({ note, accountId, ...values }) => {
    setServerError(null);
    const input = { ...values, note: note || null, accountId: accountId || null };
    try {
      const saved = expense ? await expenseService.update(expense.id, input) : await expenseService.create(input);
      if (!expense) {
        if (accountId) localStorage.setItem(LAST_ACCOUNT_KEY, accountId);
        else localStorage.removeItem(LAST_ACCOUNT_KEY);
      }
      onSaved(saved);
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  });

  return (
    <Dialog open={open} onClose={close} fullScreen={fullScreen} maxWidth="xs" fullWidth>
      <form onSubmit={onSubmit} noValidate>
        <DialogTitle>{isEdit ? 'Edit expense' : 'Add expense'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {serverError && <Alert severity="error">{serverError}</Alert>}
            <TextField
              label="Title"
              placeholder="e.g. Groceries"
              autoFocus
              {...register('title')}
              error={!!errors.title}
              helperText={errors.title?.message}
            />
            <TextField
              label="Amount"
              placeholder="0.00"
              {...register('amount')}
              error={!!errors.amount}
              helperText={errors.amount?.message}
              slotProps={{
                input: { startAdornment: <InputAdornment position="start">{currencySymbol()}</InputAdornment> },
                htmlInput: { inputMode: 'decimal', autoComplete: 'off' },
              }}
            />
            <Controller
              name="categoryId"
              control={control}
              render={({ field }) => (
                <TextField
                  select
                  label="Category"
                  {...field}
                  onChange={(e) => {
                    if (e.target.value === NEW_CATEGORY) setCreatingCategory(true);
                    else field.onChange(e);
                  }}
                  error={!!errors.categoryId}
                  helperText={errors.categoryId?.message}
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
                  <Divider />
                  <MenuItem value={NEW_CATEGORY} sx={{ gap: 1.5, color: 'primary.main' }}>
                    <AddIcon fontSize="small" sx={{ mx: 0.5 }} />
                    New category…
                  </MenuItem>
                </TextField>
              )}
            />
            <TextField
              label="Date"
              type="date"
              {...register('date')}
              error={!!errors.date}
              helperText={errors.date?.message}
              slotProps={{ inputLabel: { shrink: true } }}
            />
            {accountOptions.length > 0 && (
              <Controller
                name="accountId"
                control={control}
                render={({ field: { ref, ...field } }) => (
                  <AccountSelect
                    label="Paid from (optional)"
                    {...field}
                    inputRef={ref}
                    options={accountOptions}
                    helperText="Its balance goes down (on a card: what you owe goes up)"
                  />
                )}
              />
            )}
            <TextField
              label="Note (optional)"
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
            {isEdit ? 'Save changes' : 'Add expense'}
          </Button>
        </DialogActions>
      </form>
      <CategoryFormDialog
        open={creatingCategory}
        onClose={() => setCreatingCategory(false)}
        onSaved={(category) => {
          setCreatingCategory(false);
          setJustCreated(category);
          setValue('categoryId', category.id, { shouldValidate: true, shouldDirty: true });
          onCategoryCreated?.(category);
        }}
      />
    </Dialog>
  );
}
