import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import { formatDate } from '@/shared/utils/formatDate';
import type { Expense } from '../types/expense.types';

interface DeleteExpenseDialogProps {
  /** The expense to confirm; null keeps the dialog closed. */
  expense: Expense | null;
  deleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteExpenseDialog({ expense, deleting, onCancel, onConfirm }: DeleteExpenseDialogProps) {
  return (
    <Dialog open={!!expense} onClose={deleting ? undefined : onCancel} maxWidth="xs" fullWidth>
      <DialogTitle>Delete expense?</DialogTitle>
      <DialogContent>
        {expense && (
          <DialogContentText>
            <strong>{expense.title}</strong> ({formatCurrency(expense.amount)} on {formatDate(expense.date)}) will be
            permanently deleted. This can’t be undone.
          </DialogContentText>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onCancel} disabled={deleting}>
          Cancel
        </Button>
        <Button color="error" variant="contained" onClick={onConfirm} loading={deleting}>
          Delete
        </Button>
      </DialogActions>
    </Dialog>
  );
}
