import { useState, type ReactNode } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Snackbar from '@mui/material/Snackbar';
import type { AccountOption } from '@/shared/components/AccountSelect';
import { formatDate } from '@/shared/utils/formatDate';
import { getErrorMessage } from '@/shared/utils/getErrorMessage';
import { PayDialog } from '../components/PayDialog';
import { subscriptionService } from '../services/subscriptionService';
import type { Subscription, SubscriptionStatus } from '../types/subscription.types';

interface Notice {
  severity: 'success' | 'error';
  message: string;
  /** Offer "Undo" for this subscription's last pay/skip. */
  undoFor?: Subscription;
}

const STATUS_DONE: Record<SubscriptionStatus, string> = { active: 'Resumed', paused: 'Paused', cancelled: 'Cancelled' };

/**
 * Pay / skip / undo / pause / resume / cancel for subscriptions, with the "Mark paid" dialog and a
 * message (with Undo) afterwards. Render `elements` once; `onChanged` runs after anything changed. `accounts`: what
 * "Mark paid" offers to pay from.
 */
export function useBillActions(
  onChanged: () => void,
  accounts?: AccountOption[],
): {
  pay: (s: Subscription) => void;
  skip: (s: Subscription) => void;
  undo: (s: Subscription) => void;
  setStatus: (s: Subscription, status: SubscriptionStatus) => void;
  elements: ReactNode;
} {
  const [paying, setPaying] = useState<Subscription | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);

  const run = async <T,>(action: () => Promise<T>, success: (result: T) => Notice) => {
    setNotice(null);
    try {
      const result = await action();
      onChanged();
      setNotice(success(result));
    } catch (error) {
      setNotice({ severity: 'error', message: getErrorMessage(error) });
    }
  };

  const undo = (s: Subscription) =>
    run(
      () => subscriptionService.undo(s.id),
      ({ removedExpense }) => ({
        severity: 'success',
        message: removedExpense
          ? `Undone: “${s.name}” is unpaid again and its expense was removed`
          : `Undone: “${s.name}” is back to its earlier bill`,
      }),
    );

  const skip = (s: Subscription) =>
    run(
      () => subscriptionService.skip(s.id),
      () => ({
        severity: 'success',
        message: `Skipped the ${formatDate(s.nextDueDate)} bill of “${s.name}”`,
        undoFor: s,
      }),
    );

  const setStatus = (s: Subscription, status: SubscriptionStatus) =>
    run(
      () => subscriptionService.setStatus(s.id, status),
      () => ({ severity: 'success', message: `${STATUS_DONE[status]} “${s.name}”` }),
    );

  const elements = (
    <>
      <PayDialog
        subscription={paying}
        accounts={accounts}
        onClose={() => setPaying(null)}
        onPaid={({ subscription }) => {
          setPaying(null);
          onChanged();
          setNotice({ severity: 'success', message: `Marked “${subscription.name}” paid`, undoFor: subscription });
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
                <>
                  <Button color="inherit" size="small" onClick={() => undo(notice.undoFor!)}>
                    Undo
                  </Button>
                </>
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
