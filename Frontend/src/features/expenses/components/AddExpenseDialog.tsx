import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import InputAdornment from '@mui/material/InputAdornment';
import ListItemIcon from '@mui/material/ListItemIcon';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import { todayISO } from '@/shared/utils/dates';
import { currencySymbol } from '@/shared/utils/formatCurrency';
import { getErrorMessage } from '@/shared/utils/getErrorMessage';
import { EXPENSE_CATEGORIES } from '../constants/categories';
import { expenseFormSchema, type ExpenseFormInput, type ExpenseFormValues } from '../schemas/expense.schemas';
import { expenseService } from '../services/expenseService';
import type { Expense } from '../types/expense.types';

interface AddExpenseDialogProps {
  open: boolean;
  onClose: () => void;
  onCreated: (expense: Expense) => void;
}

const emptyForm = (): ExpenseFormInput => ({ title: '', amount: '', category: 'food', date: todayISO(), note: '' });

export function AddExpenseDialog({ open, onClose, onCreated }: AddExpenseDialogProps) {
  const fullScreen = useMediaQuery(useTheme().breakpoints.down('sm'));
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ExpenseFormInput, unknown, ExpenseFormValues>({
    resolver: zodResolver(expenseFormSchema),
    defaultValues: emptyForm(),
  });

  const close = () => {
    if (isSubmitting) return;
    reset(emptyForm());
    setServerError(null);
    onClose();
  };

  const onSubmit = handleSubmit(async ({ note, ...values }) => {
    setServerError(null);
    try {
      const expense = await expenseService.create({ ...values, note: note || null });
      reset(emptyForm());
      onCreated(expense);
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  });

  return (
    <Dialog open={open} onClose={close} fullScreen={fullScreen} maxWidth="xs" fullWidth>
      <form onSubmit={onSubmit} noValidate>
        <DialogTitle>Add expense</DialogTitle>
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
              name="category"
              control={control}
              render={({ field }) => (
                <TextField
                  select
                  label="Category"
                  {...field}
                  error={!!errors.category}
                  helperText={errors.category?.message}
                >
                  {EXPENSE_CATEGORIES.map(({ value, label, icon: Icon }) => (
                    <MenuItem key={value} value={value}>
                      <ListItemIcon sx={{ minWidth: 32, verticalAlign: 'middle' }}>
                        <Icon fontSize="small" />
                      </ListItemIcon>
                      {label}
                    </MenuItem>
                  ))}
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
            Add expense
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
