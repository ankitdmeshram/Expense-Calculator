import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
import LinearProgress from '@mui/material/LinearProgress';
import Skeleton from '@mui/material/Skeleton';
import Snackbar from '@mui/material/Snackbar';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import AccountBalanceOutlined from '@mui/icons-material/AccountBalanceOutlined';
import AddIcon from '@mui/icons-material/Add';
import ErrorOutline from '@mui/icons-material/ErrorOutlineOutlined';
import EventRepeatOutlined from '@mui/icons-material/EventRepeatOutlined';
import NotificationsNoneOutlined from '@mui/icons-material/NotificationsNoneOutlined';
import { useCategories } from '@/features/categories';
import type { AccountOption } from '@/shared/components/AccountSelect';
import { PageHeader } from '@/shared/components/PageHeader';
import { SummaryCard } from '@/shared/components/SummaryCard';
import { todayISO } from '@/shared/utils/dates';
import { relativeDue } from '@/shared/utils/dueDates';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import { formatDate } from '@/shared/utils/formatDate';
import { getErrorMessage } from '@/shared/utils/getErrorMessage';
import { useEmiActions } from '../hooks/useEmiActions';
import { useLoans } from '../hooks/useLoans';
import { loanService } from '../services/loanService';
import type { Loan } from '../types/loan.types';
import { monthlyPayment } from '../utils/loans';
import { DeleteLoanDialog } from './DeleteLoanDialog';
import { FlexiMoveDialog, type FlexiMoveKind } from './FlexiMoveDialog';
import { FlexiStatementDialog } from './FlexiStatementDialog';
import { LoanFormDialog } from './LoanFormDialog';
import { LoanCard } from './LoanCard';
import { LoanTable } from './LoanTable';
import { FlexiScheduleDialog } from './FlexiScheduleDialog';
import { LoanScheduleDialog } from './LoanScheduleDialog';

const pct = (part: number, whole: number) => (whole > 0 ? Math.min(100, Math.max(0, (part / whole) * 100)) : 0);

interface LoansViewProps {
  /** Accounts EMIs can be paid from (given by the page: accounts are another feature). */
  accountOptions?: AccountOption[];
}

/** The Loans screen: totals, loans being repaid with their progress and next EMI, then repaid ones. */
export function LoansView({ accountOptions }: LoansViewProps) {
  const { data, error, loading, refetch } = useLoans();
  const { data: categories = [] } = useCategories();
  const [today] = useState(todayISO);
  const [editing, setEditing] = useState<Loan | 'new' | null>(null);
  const [viewing, setViewing] = useState<Loan | null>(null);
  const [planning, setPlanning] = useState<Loan | null>(null);
  const [moving, setMoving] = useState<{ loan: Loan; kind: FlexiMoveKind } | null>(null);
  const [toDelete, setToDelete] = useState<Loan | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const actions = useEmiActions(refetch, accountOptions);
  const isDesktop = useMediaQuery(useTheme().breakpoints.up('lg'), { noSsr: true });

  const active = data?.filter((l) => !l.completed) ?? [];
  const repaid = data?.filter((l) => l.completed) ?? [];
  const outstanding = active.reduce((sum, l) => sum + l.outstanding, 0);
  // Flexi: what was taken out (not the whole limit), and the next due (not the full EMI).
  const borrowed = active.reduce((sum, l) => sum + (l.flexi ? l.flexi.withdrawn : l.amountLent), 0);
  const perMonth = active.reduce((sum, l) => sum + monthlyPayment(l), 0);
  const next = active[0]; // soonest EMI first
  const overdue = active.filter((l) => l.nextDueDate < today);
  const overdueTotal = overdue.reduce((sum, l) => sum + (l.nextAmount ?? l.emi), 0);

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await loanService.remove(toDelete.id);
      setNotice(`Deleted “${toDelete.name}”`);
      setToDelete(null);
      refetch();
    } catch (err) {
      setNotice(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const addButton = (
    <Button variant="contained" startIcon={<AddIcon />} onClick={() => setEditing('new')}>
      Add loan
    </Button>
  );

  const loanActions = {
    onPay: actions.pay,
    onSchedule: setViewing,
    onEdit: setEditing,
    onUndo: actions.undo,
    onDelete: setToDelete,
    onWithdraw: (loan: Loan) => setMoving({ loan, kind: 'withdrawal' }),
    onRepay: (loan: Loan) => setMoving({ loan, kind: 'repayment' }),
    onPlan: setPlanning,
  };

  // Desktop: one aligned table. Smaller screens: a card per loan.
  const cards = (items: Loan[]) =>
    isDesktop ? (
      <Card>
        <LoanTable loans={items} today={today} {...loanActions} />
      </Card>
    ) : (
      <Grid container spacing={{ xs: 1.5, sm: 2.5 }}>
        {items.map((loan) => (
          <Grid key={loan.id} size={{ xs: 12, md: 6 }}>
            <LoanCard
              loan={loan}
              today={today}
              onPay={() => actions.pay(loan)}
              onSchedule={() => setViewing(loan)}
              onEdit={() => setEditing(loan)}
              onUndo={() => actions.undo(loan)}
              onDelete={() => setToDelete(loan)}
              onWithdraw={() => loanActions.onWithdraw(loan)}
              onRepay={() => loanActions.onRepay(loan)}
              onPlan={() => setPlanning(loan)}
            />
          </Grid>
        ))}
      </Grid>
    );

  const heading = (title: string, count: number, busy = false) => (
    <Box>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 0.5 }}>
        <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 600 }}>
          {title}
        </Typography>
        {count > 0 && <Chip size="small" label={count} />}
      </Stack>
      <LinearProgress sx={{ visibility: busy ? 'visible' : 'hidden', height: 2, mb: 1 }} />
    </Box>
  );

  return (
    <>
      <PageHeader title="Loans & EMIs" subtitle="Home, car, personal loans and card EMIs" actions={addButton} />

      {error && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          action={
            <Button color="inherit" size="small" onClick={refetch}>
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      {data?.length === 0 ? (
        <Card>
          <Stack spacing={2} sx={{ alignItems: 'center', textAlign: 'center', py: 8, px: 2 }}>
            <AccountBalanceOutlined sx={{ fontSize: 48, color: 'text.disabled' }} />
            <Box>
              <Typography variant="h6">No loans yet</Typography>
              <Typography variant="body2" color="text.secondary">
                Add a home, car or personal loan, or a card EMI, to see what’s left to repay and when it ends. Each EMI
                you mark paid is recorded as an expense.
              </Typography>
            </Box>
            {addButton}
          </Stack>
        </Card>
      ) : (
        <Stack spacing={{ xs: 2, sm: 2.5 }}>
          <Grid container spacing={{ xs: 1.5, sm: 2.5 }}>
            <Grid size={{ xs: 6, md: 4 }}>
              <SummaryCard
                label="Outstanding"
                icon={<AccountBalanceOutlined />}
                value={data ? formatCurrency(outstanding) : <Skeleton width={120} />}
                footer={
                  data &&
                  borrowed > 0 &&
                  `${Math.floor(pct(borrowed - outstanding, borrowed))}% of ${formatCurrency(borrowed)} repaid`
                }
              />
            </Grid>
            <Grid size={{ xs: 6, md: 4 }}>
              <SummaryCard
                label="EMIs per month"
                icon={<EventRepeatOutlined />}
                value={data ? formatCurrency(perMonth) : <Skeleton width={120} />}
                footer={data && `${active.length} ${active.length === 1 ? 'loan' : 'loans'} being repaid`}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              {overdue.length ? (
                <SummaryCard
                  label="Overdue"
                  tone="error"
                  icon={<ErrorOutline />}
                  value={`${overdue.length} ${overdue.length === 1 ? 'EMI' : 'EMIs'} · ${formatCurrency(overdueTotal)}`}
                  footer={overdue.map((l) => l.name).join(', ')}
                />
              ) : (
                <SummaryCard
                  label="Next EMI"
                  icon={<NotificationsNoneOutlined />}
                  value={data ? (next?.name ?? '—') : <Skeleton width={120} />}
                  footer={
                    next &&
                    `${formatCurrency(next.nextAmount ?? next.emi)} · ${formatDate(next.nextDueDate)} · ${relativeDue(next.nextDueDate, today).toLowerCase()}`
                  }
                />
              )}
            </Grid>
          </Grid>

          <Box>
            {heading('Being repaid', active.length, loading && !!data)}
            {data ? (
              active.length ? (
                cards(active)
              ) : (
                <Typography color="text.secondary">All your loans are repaid.</Typography>
              )
            ) : (
              <Grid container spacing={{ xs: 1.5, sm: 2.5 }}>
                {[0, 1].map((i) => (
                  <Grid key={i} size={{ xs: 12, md: 6 }}>
                    <Skeleton variant="rounded" height={260} />
                  </Grid>
                ))}
              </Grid>
            )}
          </Box>

          {repaid.length > 0 && (
            <Box>
              {heading('Repaid', repaid.length)}
              {cards(repaid)}
            </Box>
          )}
        </Stack>
      )}

      <LoanFormDialog
        open={editing !== null}
        loan={editing === 'new' ? null : editing}
        categories={categories}
        accounts={accountOptions}
        onClose={() => setEditing(null)}
        onSaved={(saved) => {
          setNotice(editing === 'new' ? `Added “${saved.name}”` : `Saved “${saved.name}”`);
          setEditing(null);
          refetch();
        }}
      />
      <LoanScheduleDialog loan={viewing?.flexi ? null : viewing} onClose={() => setViewing(null)} />
      <FlexiScheduleDialog loan={planning} onClose={() => setPlanning(null)} />
      <FlexiStatementDialog
        loan={viewing?.flexi ? viewing : null}
        onClose={() => setViewing(null)}
        onWithdraw={loanActions.onWithdraw}
        onRepay={loanActions.onRepay}
        onChanged={(updated) => {
          setViewing(updated);
          setNotice('Deleted');
          refetch();
        }}
      />
      <FlexiMoveDialog
        target={moving}
        accounts={accountOptions}
        onClose={() => setMoving(null)}
        onDone={(updated, kind, amount) => {
          setMoving(null);
          if (viewing?.id === updated.id) setViewing(updated);
          setNotice(
            kind === 'withdrawal'
              ? `Withdrew ${formatCurrency(amount)} from “${updated.name}”`
              : `Repaid ${formatCurrency(amount)} into “${updated.name}”`,
          );
          refetch();
        }}
      />
      <DeleteLoanDialog
        loan={toDelete}
        deleting={deleting}
        onCancel={() => setToDelete(null)}
        onConfirm={confirmDelete}
      />
      {actions.elements}
      <Snackbar
        open={!!notice}
        autoHideDuration={3000}
        onClose={() => setNotice(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        message={notice}
      />
    </>
  );
}
