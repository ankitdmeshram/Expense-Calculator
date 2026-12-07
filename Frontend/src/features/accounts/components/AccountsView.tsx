import { useMemo, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Collapse from '@mui/material/Collapse';
import Grid from '@mui/material/Grid';
import Skeleton from '@mui/material/Skeleton';
import Snackbar from '@mui/material/Snackbar';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import AccountBalanceWalletOutlined from '@mui/icons-material/AccountBalanceWalletOutlined';
import AddIcon from '@mui/icons-material/Add';
import ExpandMore from '@mui/icons-material/ExpandMore';
import SwapHorizOutlined from '@mui/icons-material/SwapHorizOutlined';
import TrendingDownOutlined from '@mui/icons-material/TrendingDownOutlined';
import TrendingUpOutlined from '@mui/icons-material/TrendingUpOutlined';
import UpdateOutlined from '@mui/icons-material/UpdateOutlined';
import { useLoans } from '@/features/loans';
import { PageHeader } from '@/shared/components/PageHeader';
import { SummaryCard } from '@/shared/components/SummaryCard';
import { todayISO } from '@/shared/utils/dates';
import { formatCompactCurrency, formatCurrency } from '@/shared/utils/formatCurrency';
import { formatDate } from '@/shared/utils/formatDate';
import { getErrorMessage } from '@/shared/utils/getErrorMessage';
import { useAccounts } from '../hooks/useAccounts';
import { useNetWorth } from '../hooks/useNetWorth';
import { accountService } from '../services/accountService';
import type { Account, Transfer } from '../types/account.types';
import { isStale, payLabel, total } from '../utils/accounts';
import { AccountFormDialog } from './AccountFormDialog';
import { AccountHistoryDialog } from './AccountHistoryDialog';
import { AccountListCard, type LoanLine } from './AccountListCard';
import { DeleteAccountDialog } from './DeleteAccountDialog';
import { NetWorthChart } from './NetWorthChart';
import { TransferDialog, type TransferPreset } from './TransferDialog';
import { UpdateBalancesDialog } from './UpdateBalancesDialog';

/** "+₹12,500 since 30 Nov" */
const changeText = (change: number, since: string) =>
  `${change >= 0 ? '+' : '−'}${formatCurrency(Math.abs(change))} since ${formatDate(since)}`;

interface AccountsViewProps {
  /** The Loans page: loans are listed with what you owe (routes belong to the app). */
  loansPath: string;
}

/** Everything you own and owe, net worth and its trend; balances are entered every now and then (snapshots). */
export function AccountsView({ loansPath }: AccountsViewProps) {
  const [today] = useState(todayISO);
  const accounts = useAccounts();
  const netWorth = useNetWorth(today);
  const loans = useLoans();
  const [editing, setEditing] = useState<Account | 'new' | null>(null);
  const [updating, setUpdating] = useState<Account[] | null>(null);
  const [viewing, setViewing] = useState<Account | null>(null);
  const [toDelete, setToDelete] = useState<Account | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  /** The "Move money" dialog: a new transfer (maybe preset, e.g. paying a card), or one being edited. */
  const [moving, setMoving] = useState<{ preset?: TransferPreset; transfer?: Transfer } | null>(null);

  const reload = () => {
    accounts.refetch();
    netWorth.refetch();
  };

  const all = accounts.data;
  const open = useMemo(() => all?.filter((a) => !a.archivedAt) ?? [], [all]);
  const archived = all?.filter((a) => a.archivedAt) ?? [];
  // An edited transfer may involve an archived account: offer it too, so the form can show it.
  const transferAccounts = useMemo(() => {
    const t = moving?.transfer;
    const extra = t ? (all ?? []).filter((a) => a.archivedAt && (a.id === t.from.id || a.id === t.to.id)) : [];
    return [...open, ...extra];
  }, [open, all, moving]);
  const owned = open.filter((a) => a.kind === 'asset');
  const owedAccounts = open.filter((a) => a.kind === 'liability');
  const loanLines: LoanLine[] = (loans.data ?? [])
    .filter((l) => !l.completed)
    .map((l) => ({ id: l.id, name: l.name, outstanding: l.outstanding, emi: l.nextAmount ?? l.emi }));
  const sumOf = (list: Account[]) =>
    total(list.filter((a) => a.includeInNetWorth).map((a) => a.liveBalance ?? a.balance ?? 0));
  const stale = open.filter((a) => isStale(a, today));

  const nw = netWorth.data;
  const previous = nw && nw.history.length > 1 ? nw.history[nw.history.length - 2]! : null;
  const change = nw && previous ? Math.round((nw.netWorth - previous.netWorth) * 100) / 100 : null;

  const run = async (action: () => Promise<unknown>, done: string) => {
    try {
      await action();
      setNotice(done);
      reload();
    } catch (error) {
      setNotice(getErrorMessage(error));
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    await run(() => accountService.remove(toDelete.id), `Deleted “${toDelete.name}”`);
    setDeleting(false);
    setToDelete(null);
  };

  const actions = {
    onUpdate: (a: Account) => setUpdating([a]),
    onHistory: setViewing,
    onEdit: setEditing,
    onArchive: (a: Account) => {
      setToDelete(null);
      void run(() => accountService.archive(a.id), `Archived “${a.name}”. It no longer counts from today.`);
    },
    onRestore: (a: Account) => void run(() => accountService.restore(a.id), `Restored “${a.name}”`),
    onDelete: setToDelete,
    onMove: (a: Account) =>
      setMoving({ preset: a.kind === 'liability' ? { toAccountId: a.id } : { fromAccountId: a.id } }),
    onPay: (a: Account) => {
      // From the first bank account (the usual way bills are paid), the whole amount owed.
      const bank = open.find((x) => x.type === 'bank');
      setMoving({
        preset: {
          title: payLabel(a),
          fromAccountId: bank?.id,
          toAccountId: a.id,
          amount: a.liveBalance && a.liveBalance > 0 ? a.liveBalance : undefined,
        },
      });
    },
  };

  const headerActions = (
    <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
      <Button variant="outlined" startIcon={<AddIcon />} onClick={() => setEditing('new')}>
        Add account
      </Button>
      {open.length > 1 && (
        <Button variant="outlined" startIcon={<SwapHorizOutlined />} onClick={() => setMoving({})}>
          Move money
        </Button>
      )}
      {open.length > 0 && (
        <Button variant="contained" startIcon={<UpdateOutlined />} onClick={() => setUpdating(open)}>
          Update balances
        </Button>
      )}
    </Stack>
  );

  const nothingYet = all?.length === 0 && loanLines.length === 0;

  return (
    <>
      <PageHeader title="Accounts" subtitle="What you own and owe, and your net worth" actions={headerActions} />

      {(accounts.error || netWorth.error) && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          action={
            <Button color="inherit" size="small" onClick={reload}>
              Retry
            </Button>
          }
        >
          {accounts.error ?? netWorth.error}
        </Alert>
      )}

      {nothingYet ? (
        <Card>
          <Stack spacing={2} sx={{ alignItems: 'center', textAlign: 'center', py: 8, px: 2 }}>
            <AccountBalanceWalletOutlined sx={{ fontSize: 48, color: 'text.disabled' }} />
            <Box sx={{ maxWidth: 520 }}>
              <Typography variant="h6">See your whole financial picture</Typography>
              <Typography variant="body2" color="text.secondary">
                Add your bank accounts, cash, deposits, investments and credit cards with their balance today. Update
                them once a month to see your net worth grow. Loans from Loans & EMIs count automatically.
              </Typography>
            </Box>
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => setEditing('new')}>
              Add your first account
            </Button>
          </Stack>
        </Card>
      ) : (
        <Stack spacing={{ xs: 2, sm: 2.5 }}>
          {stale.length > 0 && (
            <Alert
              severity="warning"
              action={
                <Button color="inherit" size="small" onClick={() => setUpdating(open)}>
                  Update
                </Button>
              }
            >
              {stale.length === 1
                ? `${stale[0]!.name}’s balance is more than a month old.`
                : `${stale.length} balances are more than a month old.`}
            </Alert>
          )}

          <Grid container spacing={{ xs: 1.5, sm: 2.5 }}>
            <Grid size={{ xs: 12, md: 4 }}>
              <SummaryCard
                label="Net worth"
                icon={<AccountBalanceWalletOutlined />}
                value={nw ? formatCurrency(nw.netWorth) : <Skeleton width={140} />}
                footer={
                  nw &&
                  (change !== null && previous ? changeText(change, previous.date) : 'What you own minus what you owe')
                }
              />
            </Grid>
            <Grid size={{ xs: 6, md: 4 }}>
              <SummaryCard
                label="You own"
                icon={<TrendingUpOutlined />}
                value={nw ? formatCurrency(nw.assets) : <Skeleton width={120} />}
                footer={all && `${owned.length} ${owned.length === 1 ? 'account' : 'accounts'}`}
              />
            </Grid>
            <Grid size={{ xs: 6, md: 4 }}>
              <SummaryCard
                label="You owe"
                icon={<TrendingDownOutlined />}
                value={nw ? formatCurrency(nw.liabilities) : <Skeleton width={120} />}
                footer={
                  nw &&
                  (nw.loans > 0 ? `${formatCompactCurrency(nw.loans)} of it on loans` : 'Cards and money borrowed')
                }
              />
            </Grid>
          </Grid>

          <Card sx={{ p: { xs: 2, sm: 2.5 } }}>
            <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 600 }}>
              Net worth over time
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
              At the end of each month, from the balances you entered
            </Typography>
            {!nw ? (
              <Skeleton variant="rounded" height={240} />
            ) : nw.history.length > 1 ? (
              <NetWorthChart history={nw.history} height={240} />
            ) : (
              <Stack sx={{ height: 120, alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
                <Typography variant="body2" color="text.secondary">
                  Your trend starts next month: update your balances then, and it builds up month by month.
                </Typography>
              </Stack>
            )}
          </Card>

          <Grid container spacing={{ xs: 2, sm: 2.5 }}>
            <Grid size={{ xs: 12, md: 6 }}>
              {all ? (
                <AccountListCard
                  title="What you own"
                  total={sumOf(owned)}
                  accounts={owned}
                  today={today}
                  empty={
                    <Typography variant="body2" color="text.secondary">
                      Bank accounts, cash, deposits, investments… Add one to count it.
                    </Typography>
                  }
                  {...actions}
                />
              ) : (
                <Skeleton variant="rounded" height={280} />
              )}
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              {all ? (
                <AccountListCard
                  title="What you owe"
                  total={total([sumOf(owedAccounts), ...loanLines.map((l) => l.outstanding)])}
                  accounts={owedAccounts}
                  loans={loanLines}
                  loansPath={loansPath}
                  today={today}
                  empty={
                    <Typography variant="body2" color="text.secondary">
                      Nothing owed. Credit cards and money borrowed go here; loans come from Loans & EMIs.
                    </Typography>
                  }
                  {...actions}
                />
              ) : (
                <Skeleton variant="rounded" height={280} />
              )}
            </Grid>
          </Grid>

          {archived.length > 0 && (
            <Box>
              <Button
                color="inherit"
                onClick={() => setShowArchived((v) => !v)}
                endIcon={
                  <ExpandMore
                    sx={{ transform: showArchived ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }}
                  />
                }
                sx={{ color: 'text.secondary', mb: 1 }}
              >
                Archived ({archived.length})
              </Button>
              <Collapse in={showArchived} unmountOnExit>
                <AccountListCard
                  title="Archived"
                  total={0}
                  accounts={archived}
                  today={today}
                  empty={null}
                  {...actions}
                />
              </Collapse>
            </Box>
          )}
        </Stack>
      )}

      <AccountFormDialog
        open={editing !== null}
        account={editing === 'new' ? null : editing}
        onClose={() => setEditing(null)}
        onSaved={(saved) => {
          setNotice(editing === 'new' ? `Added “${saved.name}”` : `Saved “${saved.name}”`);
          setEditing(null);
          reload();
        }}
      />
      <UpdateBalancesDialog
        open={updating !== null}
        accounts={updating ?? []}
        onClose={() => setUpdating(null)}
        onSaved={(count) => {
          setNotice(`Saved ${count} ${count === 1 ? 'balance' : 'balances'}`);
          setUpdating(null);
          setViewing(null);
          reload();
        }}
      />
      <AccountHistoryDialog
        account={viewing}
        onClose={() => setViewing(null)}
        onUpdate={(a) => setUpdating([a])}
        onEditTransfer={(transfer) => setMoving({ transfer })}
        onChanged={reload}
      />
      <TransferDialog
        open={moving !== null}
        accounts={transferAccounts}
        transfer={moving?.transfer}
        preset={moving?.preset}
        onClose={() => setMoving(null)}
        onSaved={(t) => {
          setNotice(
            `${moving?.transfer ? 'Saved' : 'Moved'} ${formatCurrency(t.amount)} from ${t.from.name} to ${t.to.name}`,
          );
          setMoving(null);
          setViewing(null);
          reload();
        }}
      />
      <DeleteAccountDialog
        account={toDelete}
        deleting={deleting}
        onCancel={() => setToDelete(null)}
        onConfirm={() => void confirmDelete()}
        onArchive={actions.onArchive}
      />
      <Snackbar
        open={!!notice}
        autoHideDuration={3500}
        onClose={() => setNotice(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        message={notice}
      />
    </>
  );
}
