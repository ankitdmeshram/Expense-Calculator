import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import { formatDate } from '@/shared/utils/formatDate';
import type { Income } from '../types/income.types';

interface DeleteIncomeDialogProps {
  /** The income to confirm; null keeps the dialog closed. */
  income: Income | null;
  deleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteIncomeDialog({ income, deleting, onCancel, onConfirm }: DeleteIncomeDialogProps) {
  return (
    <Dialog open={!!income} onClose={deleting ? undefined : onCancel} maxWidth="xs" fullWidth>
      <DialogTitle>Delete income?</DialogTitle>
      <DialogContent>
        {income && (
          <DialogContentText>
            <strong>{income.title}</strong> ({formatCurrency(income.amount)} on {formatDate(income.date)}) will be
            permanently deleted
            {income.account ? `, and ${income.account.name}’s balance goes back down` : ''}. This can’t be undone.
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
