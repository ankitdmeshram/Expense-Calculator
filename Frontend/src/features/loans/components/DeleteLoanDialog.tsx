import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import type { Loan } from '../types/loan.types';

interface DeleteLoanDialogProps {
  loan: Loan | null;
  deleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteLoanDialog({ loan, deleting, onCancel, onConfirm }: DeleteLoanDialogProps) {
  return (
    <Dialog open={!!loan} onClose={deleting ? undefined : onCancel} maxWidth="xs" fullWidth>
      <DialogTitle>Delete loan?</DialogTitle>
      <DialogContent>
        {loan && (
          <DialogContentText>
            <strong>{loan.name}</strong> and its schedule will be deleted.{' '}
            {loan.paidCount > 0 &&
              `The ${loan.paidCount} ${loan.paidCount === 1 ? 'EMI' : 'EMIs'} already recorded stay in your expenses.`}
          </DialogContentText>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onCancel} disabled={deleting}>
          Keep it
        </Button>
        <Button color="error" variant="contained" onClick={onConfirm} loading={deleting}>
          Delete
        </Button>
      </DialogActions>
    </Dialog>
  );
}
