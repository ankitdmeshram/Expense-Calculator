import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import type { Account } from '../types/account.types';

interface DeleteAccountDialogProps {
  account: Account | null;
  deleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  /** Offered instead, for an open account: keeps its history. */
  onArchive: (account: Account) => void;
}

export function DeleteAccountDialog({ account, deleting, onCancel, onConfirm, onArchive }: DeleteAccountDialogProps) {
  return (
    <Dialog open={!!account} onClose={deleting ? undefined : onCancel} maxWidth="xs" fullWidth>
      <DialogTitle>Delete account?</DialogTitle>
      <DialogContent>
        {account && (
          <DialogContentText>
            <strong>{account.name}</strong> and its {account.entries === 1 ? 'balance' : `${account.entries} balances`}{' '}
            will be deleted, and your past net worth will change.
            {!account.archivedAt && ' If the account was closed, archive it instead: it keeps its history.'}
          </DialogContentText>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onCancel} disabled={deleting}>
          Keep it
        </Button>
        {account && !account.archivedAt && (
          <Button onClick={() => onArchive(account)} disabled={deleting}>
            Archive
          </Button>
        )}
        <Button color="error" variant="contained" onClick={onConfirm} loading={deleting}>
          Delete
        </Button>
      </DialogActions>
    </Dialog>
  );
}
