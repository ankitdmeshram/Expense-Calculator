import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import type { Bill } from "../types/bill.types";

interface DeleteBillDialogProps {
  bill: Bill | null;
  deleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteBillDialog({
  bill,
  deleting,
  onCancel,
  onConfirm,
}: DeleteBillDialogProps) {
  return (
    <Dialog
      open={!!bill}
      onClose={deleting ? undefined : onCancel}
      maxWidth="xs"
      fullWidth
    >
      <DialogTitle>Delete bill?</DialogTitle>
      <DialogContent>
        {bill && (
          <DialogContentText>
            <strong>{bill.name}</strong> will be deleted.{" "}
            {bill.paidCount > 0 &&
              `The ${bill.paidCount} ${bill.paidCount === 1 ? "payment" : "payments"} already recorded stay in your expenses. `}
            If you no longer get this bill, <strong>Stop tracking</strong> it
            instead to keep its history here.
          </DialogContentText>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onCancel} disabled={deleting}>
          Keep it
        </Button>
        <Button
          color="error"
          variant="contained"
          onClick={onConfirm}
          loading={deleting}
        >
          Delete
        </Button>
      </DialogActions>
    </Dialog>
  );
}
