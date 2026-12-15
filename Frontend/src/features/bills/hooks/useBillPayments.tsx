import { useState, type ReactNode } from "react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Snackbar from "@mui/material/Snackbar";
import type { AccountOption } from "@/shared/components/AccountSelect";
import { formatCurrency } from "@/shared/utils/formatCurrency";
import { formatDate } from "@/shared/utils/formatDate";
import { getErrorMessage } from "@/shared/utils/getErrorMessage";
import { BillPayDialog } from "../components/BillPayDialog";
import { billService } from "../services/billService";
import type { Bill, BillStatus } from "../types/bill.types";

interface Notice {
  severity: "success" | "error";
  message: string;
  /** Offer "Undo" for this bill's last pay/skip. */
  undoFor?: Bill;
}

const STATUS_DONE: Record<BillStatus, string> = {
  active: "Resumed",
  paused: "Paused",
  stopped: "Stopped tracking",
};

/**
 * Pay / skip / undo / pause / resume / stop for bills, with the "Mark paid" dialog and a message (with Undo)
 * afterwards. Render `elements` once; `onChanged` runs after anything changed. `accounts`: what "Mark paid"
 * offers to pay from.
 */
export function useBillPayments(
  onChanged: () => void,
  accounts?: AccountOption[],
): {
  pay: (b: Bill) => void;
  skip: (b: Bill) => void;
  undo: (b: Bill) => void;
  setStatus: (b: Bill, status: BillStatus) => void;
  elements: ReactNode;
} {
  const [paying, setPaying] = useState<Bill | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);

  const run = async <T,>(
    action: () => Promise<T>,
    success: (result: T) => Notice,
  ) => {
    setNotice(null);
    try {
      const result = await action();
      onChanged();
      setNotice(success(result));
    } catch (error) {
      setNotice({ severity: "error", message: getErrorMessage(error) });
    }
  };

  const undo = (b: Bill) =>
    run(
      () => billService.undo(b.id),
      ({ removedExpense }) => ({
        severity: "success",
        message: removedExpense
          ? `Undone: “${b.name}” is unpaid again and its expense was removed`
          : `Undone: “${b.name}” is back to its earlier bill`,
      }),
    );

  const skip = (b: Bill) =>
    run(
      () => billService.skip(b.id),
      () => ({
        severity: "success",
        message: `Skipped the ${formatDate(b.nextDueDate)} “${b.name}” bill`,
        undoFor: b,
      }),
    );

  const setStatus = (b: Bill, status: BillStatus) =>
    run(
      () => billService.setStatus(b.id, status),
      () => ({
        severity: "success",
        message: `${STATUS_DONE[status]} “${b.name}”`,
      }),
    );

  const elements = (
    <>
      <BillPayDialog
        bill={paying}
        accounts={accounts}
        onClose={() => setPaying(null)}
        onPaid={({ bill, expense }) => {
          setPaying(null);
          onChanged();
          setNotice({
            severity: "success",
            message: `Paid “${bill.name}”: ${formatCurrency(expense.amount)}`,
            undoFor: bill,
          });
        }}
      />
      <Snackbar
        open={!!notice}
        autoHideDuration={notice?.undoFor ? 6000 : 4000}
        onClose={(_e, reason) => reason !== "clickaway" && setNotice(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        {notice ? (
          <Alert
            severity={notice.severity}
            variant="filled"
            onClose={() => setNotice(null)}
            action={
              notice.undoFor && (
                <Button
                  color="inherit"
                  size="small"
                  onClick={() => undo(notice.undoFor!)}
                >
                  Undo
                </Button>
              )
            }
          >
            {notice.message}
          </Alert>
        ) : undefined}
      </Snackbar>
    </>
  );

  return { pay: setPaying, skip, undo, setStatus, elements };
}
