import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import type { Subscription } from '../types/subscription.types';

interface DeleteSubscriptionDialogProps {
  subscription: Subscription | null;
  deleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteSubscriptionDialog({
  subscription,
  deleting,
  onCancel,
  onConfirm,
}: DeleteSubscriptionDialogProps) {
  return (
    <Dialog open={!!subscription} onClose={deleting ? undefined : onCancel} maxWidth="xs" fullWidth>
      <DialogTitle>Delete subscription?</DialogTitle>
      <DialogContent>
        {subscription && (
          <DialogContentText>
            <strong>{subscription.name}</strong> will be deleted.{' '}
            {subscription.paidCount > 0 &&
              `The ${subscription.paidCount} ${subscription.paidCount === 1 ? 'payment' : 'payments'} already recorded stay in your expenses. `}
            If you just stopped paying for it, <strong>Cancel</strong> it instead to keep its history here.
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
