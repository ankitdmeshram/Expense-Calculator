import type { ReactNode } from 'react';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';

interface ConfirmUserActionDialogProps {
  open: boolean;
  title: string;
  message: ReactNode;
  confirmLabel: string;
  color?: 'primary' | 'warning' | 'error';
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

/** Asks before a sensitive change to someone else's account (role, disable/enable). */
export function ConfirmUserActionDialog({
  open,
  title,
  message,
  confirmLabel,
  color = 'primary',
  busy,
  onCancel,
  onConfirm,
}: ConfirmUserActionDialogProps) {
  return (
    <Dialog open={open} onClose={busy ? undefined : onCancel} maxWidth="xs" fullWidth>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <DialogContentText component="div">{message}</DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <Button color={color} variant="contained" onClick={onConfirm} loading={busy}>
          {confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
