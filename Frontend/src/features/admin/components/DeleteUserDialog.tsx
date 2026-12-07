import { useState } from 'react';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import TextField from '@mui/material/TextField';
import type { AdminUser } from '../types/admin.types';

interface DeleteUserDialogProps {
  user: AdminUser | null;
  deleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  /** Offered as the safer alternative when the account is still active. */
  onDisableInstead?: () => void;
}

/** Deleting wipes all of a user's data, so the admin has to type the email to confirm. */
export function DeleteUserDialog({ user, deleting, onCancel, onConfirm, onDisableInstead }: DeleteUserDialogProps) {
  const [typed, setTyped] = useState('');
  const [forUserId, setForUserId] = useState(user?.id);
  if (forUserId !== user?.id) {
    // A different user (or none): start with an empty field.
    setForUserId(user?.id);
    setTyped('');
  }
  const matches = !!user && typed.trim().toLowerCase() === user.email.toLowerCase();
  const canDisableInstead = !!onDisableInstead && !!user && !user.disabledAt && user.role !== 'admin';

  return (
    <Dialog open={!!user} onClose={deleting ? undefined : onCancel} maxWidth="xs" fullWidth>
      <DialogTitle>Delete user?</DialogTitle>
      <DialogContent>
        <DialogContentText sx={{ mb: 2 }}>
          <strong>{user?.name}</strong> and all their expenses, accounts, loans and other data will be permanently
          deleted. This can’t be undone.
          {canDisableInstead && ' To block access but keep their data, disable the account instead.'}
        </DialogContentText>
        <TextField
          autoFocus
          label={`Type ${user?.email ?? 'the email'} to confirm`}
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          disabled={deleting}
          autoComplete="off"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && matches && !deleting) onConfirm();
          }}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onCancel} disabled={deleting}>
          Cancel
        </Button>
        {canDisableInstead && (
          <Button onClick={onDisableInstead} disabled={deleting}>
            Disable instead
          </Button>
        )}
        <Button color="error" variant="contained" onClick={onConfirm} loading={deleting} disabled={!matches}>
          Delete
        </Button>
      </DialogActions>
    </Dialog>
  );
}
