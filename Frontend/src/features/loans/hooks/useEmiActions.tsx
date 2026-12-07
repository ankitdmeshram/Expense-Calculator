import { useState, type ReactNode } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Snackbar from '@mui/material/Snackbar';
import type { AccountOption } from '@/shared/components/AccountSelect';
import { getErrorMessage } from '@/shared/utils/getErrorMessage';
import { EmiPayDialog } from '../components/EmiPayDialog';
import { loanService } from '../services/loanService';
import type { Loan } from '../types/loan.types';

interface Notice {
  severity: 'success' | 'error';
  message: string;
  /** Offer "Undo" for this loan's last EMI paid. */
  undoFor?: Loan;
}

/**
 * Pay / undo for loan EMIs, with the "Mark paid" dialog and a message (with Undo) afterwards.
 * Render `elements` once; `onChanged` runs after anything changed. `accounts`: what "Mark paid" offers to pay from.
 */
export function useEmiActions(
  onChanged: () => void,
  accounts?: AccountOption[],
): {
  pay: (loan: Loan) => void;
  undo: (loan: Loan) => void;
  elements: ReactNode;
} {
  const [paying, setPaying] = useState<Loan | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);

  const undo = async (loan: Loan) => {
    setNotice(null);
    try {
      const { removedExpense } = await loanService.undo(loan.id);
      onChanged();
      setNotice({
        severity: 'success',
        message: removedExpense
          ? `Undone: the last ${loan.flexi ? 'due' : 'EMI'} of “${loan.name}” is unpaid again and its expense was removed`
          : `Undone: “${loan.name}” is back to its earlier ${loan.flexi ? 'due' : 'EMI'}`,
      });
    } catch (error) {
      setNotice({ severity: 'error', message: getErrorMessage(error) });
    }
  };

  const elements = (
    <>
      <EmiPayDialog
        loan={paying}
        accounts={accounts}
        onClose={() => setPaying(null)}
        onPaid={({ loan }) => {
          setPaying(null);
          onChanged();
          setNotice({
            severity: 'success',
            message: loan.completed
              ? `Last ${loan.flexi ? 'due' : 'EMI'} paid: “${loan.name}” is ${loan.flexi ? 'done' : 'fully repaid'}`
              : `${loan.flexi ? 'Due' : 'EMI'} ${loan.instalmentsPaid} of ${loan.instalments} paid for “${loan.name}”`,
            undoFor: loan,
          });
        }}
      />
      <Snackbar
        open={!!notice}
        autoHideDuration={notice?.undoFor ? 6000 : 4000}
        onClose={(_e, reason) => reason !== 'clickaway' && setNotice(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        {notice ? (
          <Alert
            severity={notice.severity}
            variant="filled"
            onClose={() => setNotice(null)}
            action={
              notice.undoFor && (
                <Button color="inherit" size="small" onClick={() => void undo(notice.undoFor!)}>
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

  return { pay: setPaying, undo: (loan) => void undo(loan), elements };
}
