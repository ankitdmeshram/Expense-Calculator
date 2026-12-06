import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import type { Category } from '../types/category.types';

interface DeleteCategoryDialogProps {
  /** The category to confirm; null keeps the dialog closed. */
  category: Category | null;
  deleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteCategoryDialog({ category, deleting, onCancel, onConfirm }: DeleteCategoryDialogProps) {
  const count = category?.expenseCount ?? 0;
  return (
    <Dialog open={!!category} onClose={deleting ? undefined : onCancel} maxWidth="xs" fullWidth>
      <DialogTitle>Delete category?</DialogTitle>
      <DialogContent>
        {category && (
          <DialogContentText>
            <strong>{category.name}</strong> will be deleted.{' '}
            {count > 0
              ? `Its ${count} ${count === 1 ? 'expense moves' : 'expenses move'} to “Other”; no expense is deleted.`
              : 'No expenses use it.'}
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
