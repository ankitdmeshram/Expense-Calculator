import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Tabs from '@mui/material/Tabs';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import AccountBalanceOutlined from '@mui/icons-material/AccountBalanceOutlined';
import CallMadeOutlined from '@mui/icons-material/CallMadeOutlined';
import CallReceivedOutlined from '@mui/icons-material/CallReceivedOutlined';
import DeleteOutlined from '@mui/icons-material/DeleteOutlined';
import FactCheckOutlined from '@mui/icons-material/FactCheckOutlined';
import ReceiptLongOutlined from '@mui/icons-material/ReceiptLongOutlined';
import SavingsOutlined from '@mui/icons-material/SavingsOutlined';
import { useQuery } from '@/shared/hooks/useQuery';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import { formatDate } from '@/shared/utils/formatDate';
import { getErrorMessage } from '@/shared/utils/getErrorMessage';
import { accountService } from '../services/accountService';
import { transferService } from '../services/transferService';
import type { Account, ActivityItem, BalanceEntry, Transfer } from '../types/account.types';
import { ACCOUNT_TYPES } from '../utils/accounts';
import { AccountAvatar } from './AccountAvatar';
import { NetWorthChart } from './NetWorthChart';

interface AccountHistoryDialogProps {
  account: Account | null;
  onClose: () => void;
  onUpdate: (account: Account) => void;
  /** A transfer in the activity was picked to edit. */
  onEditTransfer: (transfer: Transfer) => void;
  /** A balance or a transfer was deleted: the page's numbers change. */
  onChanged: () => void;
}

/** One account: its balance now, what moved in and out of it, and every balance entered. */
export function AccountHistoryDialog(props: AccountHistoryDialogProps) {
  const fullScreen = useMediaQuery(useTheme().breakpoints.down('sm'));
  return (
    <Dialog open={!!props.account} onClose={props.onClose} fullScreen={fullScreen} maxWidth="sm" fullWidth>
      {props.account && <Details key={props.account.id} {...props} account={props.account} />}
    </Dialog>
  );
}

const isTransfer = (item: ActivityItem) => item.kind === 'transfer_in' || item.kind === 'transfer_out';

/** "+₹1,240" / "−₹1,240" */
const signed = (n: number) => `${n > 0 ? '+' : '−'}${formatCurrency(Math.abs(n))}`;

function Details({
  account,
  onClose,
  onUpdate,
  onEditTransfer,
  onChanged,
}: AccountHistoryDialogProps & { account: Account }) {
  const [tab, setTab] = useState<'activity' | 'balances'>('activity');
  const balances = useQuery(`balances:${account.id}`, (signal) => accountService.balances(account.id, signal));
  const activity = useQuery(`activity:${account.id}`, (signal) => accountService.activity(account.id, signal));
  const [busy, setBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const owed = account.kind === 'liability';

  const act = async (key: string, action: () => Promise<unknown>, after: () => void) => {
    setBusy(key);
    setActionError(null);
    try {
      await action();
      after();
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const deleteBalance = (entry: BalanceEntry) =>
    act(
      entry.asOf,
      () => accountService.deleteBalance(account.id, entry.asOf),
      () => {
        balances.refetch();
        activity.refetch();
        onChanged();
      },
    );
  const openTransfer = (item: ActivityItem) =>
    act(
      item.id,
      () => transferService.find(item.id).then(onEditTransfer),
      () => undefined,
    );
  const deleteTransfer = (item: ActivityItem) =>
    act(
      item.id,
      () => transferService.remove(item.id),
      () => {
        activity.refetch();
        balances.refetch();
        onChanged();
      },
    );

  const error = actionError ?? balances.error ?? activity.error;
  const live = account.liveBalance ?? account.balance;

  return (
    <>
      <DialogTitle component="div" sx={{ pb: 1 }}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
          <AccountAvatar type={account.type} />
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography variant="h6" component="h2" noWrap>
              {account.name}
            </Typography>
            <Typography variant="body2" color="text.secondary" noWrap>
              {[ACCOUNT_TYPES[account.type].label, account.institution].filter(Boolean).join(' · ')}
              {account.archivedAt && ` · archived ${formatDate(account.archivedAt.slice(0, 10))}`}
            </Typography>
          </Box>
          <Box sx={{ textAlign: 'right' }}>
            <Typography variant="h6" component="p" sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
              {live === null ? '—' : formatCurrency(live)}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {owed ? 'owed now' : 'now'}
            </Typography>
          </Box>
        </Stack>
        {account.since.count > 0 && account.balanceDate && (
          <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 1 }}>
            {formatCurrency(account.balance ?? 0)} entered on {formatDate(account.balanceDate)}
            {account.since.moneyOut > 0 && `, ${formatCurrency(account.since.moneyOut)} ${owed ? 'spent' : 'out'}`}
            {account.since.moneyIn > 0 && `, ${formatCurrency(account.since.moneyIn)} ${owed ? 'paid' : 'in'}`} since.
          </Typography>
        )}
      </DialogTitle>
      <Tabs value={tab} onChange={(_, v: 'activity' | 'balances') => setTab(v)} sx={{ px: 3 }}>
        <Tab value="activity" label="Activity" />
        <Tab value="balances" label={`Balances entered (${account.entries})`} />
      </Tabs>
      <Divider />
      <DialogContent sx={{ minHeight: 320 }}>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        {tab === 'activity' ? (
          !activity.data ? (
            <Skeleton variant="rounded" height={200} />
          ) : activity.data.length === 0 ? (
            <Typography variant="body2" color="text.secondary" sx={{ py: 4, textAlign: 'center' }}>
              Nothing yet. Pick this account under “Paid from” when you add an expense or “Received in” when you add
              income, or move money to or from it: its balance then follows along between the balances you enter.
            </Typography>
          ) : (
            <Stack divider={<Divider />}>
              {activity.data.map((item) => (
                <ActivityRow
                  key={`${item.kind}:${item.id}`}
                  item={item}
                  owed={owed}
                  busy={busy === item.id}
                  onOpen={isTransfer(item) ? () => void openTransfer(item) : undefined}
                  onDelete={isTransfer(item) ? () => void deleteTransfer(item) : undefined}
                />
              ))}
            </Stack>
          )
        ) : !balances.data ? (
          <Skeleton variant="rounded" height={200} />
        ) : (
          <BalancesTable
            account={account}
            entries={balances.data}
            busy={busy}
            onDelete={(e) => void deleteBalance(e)}
          />
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose}>Close</Button>
        {!account.archivedAt && (
          <Button variant="contained" onClick={() => onUpdate(account)}>
            Update balance
          </Button>
        )}
      </DialogActions>
    </>
  );
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const ACTIVITY_ICON = {
  expense: ReceiptLongOutlined,
  income: SavingsOutlined,
  transfer_in: CallReceivedOutlined,
  transfer_out: CallMadeOutlined,
  loan_withdrawal: AccountBalanceOutlined,
  loan_repayment: AccountBalanceOutlined,
  balance: FactCheckOutlined,
} as const;

/**
 * One line of the activity: a movement (with the balance after it) or a balance entered (with how far it was
 * from what was expected). Transfers open for editing and can be deleted.
 */
function ActivityRow({
  item,
  owed,
  busy,
  onOpen,
  onDelete,
}: {
  item: ActivityItem;
  owed: boolean;
  busy: boolean;
  onOpen?: () => void;
  onDelete?: () => void;
}) {
  const Icon = ACTIVITY_ICON[item.kind];
  const isBalance = item.kind === 'balance';
  const moneyIn = item.kind === 'income' || item.kind === 'transfer_in' || item.kind === 'loan_withdrawal';
  const title =
    item.kind === 'transfer_out'
      ? `To ${item.title}`
      : item.kind === 'transfer_in'
        ? `From ${item.title}`
        : item.kind === 'loan_withdrawal'
          ? `Withdrawn from ${item.title}`
          : item.kind === 'loan_repayment'
            ? `Repaid to ${item.title}`
            : item.title;
  const detail = item.kind === 'income' && item.detail ? capitalize(item.detail) : item.detail;
  // From the account's side: money in is +; on a card, spending raises what's owed (+) and money in lowers it.
  const sign = owed ? (moneyIn ? -1 : 1) : moneyIn ? 1 : -1;
  const good = owed ? sign < 0 : sign > 0;
  const body = (
    <>
      <Avatar
        sx={{
          width: 32,
          height: 32,
          bgcolor: isBalance ? 'primary.main' : 'action.hover',
          color: isBalance ? 'primary.contrastText' : 'text.secondary',
        }}
      >
        <Icon sx={{ fontSize: 18 }} />
      </Avatar>
      <Box sx={{ minWidth: 0, flex: 1, textAlign: 'left' }}>
        <Typography variant="body2" sx={{ fontWeight: isBalance ? 600 : 500 }} noWrap>
          {title}
        </Typography>
        <Typography variant="caption" color="text.secondary" component="div" noWrap>
          {formatDate(item.date)}
          {detail && ` · ${detail}`}
        </Typography>
      </Box>
      <Box sx={{ textAlign: 'right', flexShrink: 0 }}>
        {isBalance ? (
          <>
            <Typography variant="body2" sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
              {formatCurrency(item.amount)}
            </Typography>
            <Typography
              variant="caption"
              component="div"
              sx={{
                whiteSpace: 'nowrap',
                color: item.unrecorded ? 'warning.main' : 'text.secondary',
                fontWeight: item.unrecorded ? 600 : 400,
              }}
            >
              {item.unrecorded === null || item.unrecorded === undefined
                ? 'First balance'
                : item.unrecorded === 0
                  ? 'As expected'
                  : `${signed(item.unrecorded)} unrecorded`}
            </Typography>
          </>
        ) : (
          <>
            <Typography
              variant="body2"
              sx={{ fontWeight: 600, whiteSpace: 'nowrap', color: good ? 'success.main' : 'text.primary' }}
            >
              {sign > 0 ? '+' : '−'}
              {formatCurrency(item.amount)}
            </Typography>
            {item.balanceAfter !== null && (
              <Tooltip title={owed ? 'Owed after this' : 'Balance after this'}>
                <Typography variant="caption" color="text.secondary" component="div" sx={{ whiteSpace: 'nowrap' }}>
                  {formatCurrency(item.balanceAfter)}
                </Typography>
              </Tooltip>
            )}
          </>
        )}
      </Box>
    </>
  );
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', bgcolor: isBalance ? 'action.hover' : undefined }}>
      {onOpen ? (
        <ButtonBase
          onClick={onOpen}
          disabled={busy}
          aria-label={`Edit transfer: ${title}`}
          sx={{
            flex: 1,
            minWidth: 0,
            justifyContent: 'flex-start',
            gap: 1.5,
            p: 1,
            borderRadius: 1,
            '&:hover': { bgcolor: 'action.hover' },
          }}
        >
          {body}
        </ButtonBase>
      ) : (
        <Stack direction="row" spacing={1.5} sx={{ flex: 1, minWidth: 0, alignItems: 'center', p: 1 }}>
          {body}
        </Stack>
      )}
      <Box sx={{ width: 34, flexShrink: 0 }}>
        {onDelete && (
          <Tooltip title="Delete this transfer">
            <IconButton size="small" aria-label={`Delete transfer: ${title}`} disabled={busy} onClick={onDelete}>
              <DeleteOutlined fontSize="small" />
            </IconButton>
          </Tooltip>
        )}
      </Box>
    </Stack>
  );
}

function BalancesTable({
  account,
  entries,
  busy,
  onDelete,
}: {
  account: Account;
  entries: BalanceEntry[];
  busy: string | null;
  onDelete: (entry: BalanceEntry) => void;
}) {
  const owed = account.kind === 'liability';
  // Oldest first for the chart.
  const points = [...entries].reverse().map((e) => ({ date: e.asOf, assets: 0, liabilities: 0, netWorth: e.balance }));
  return (
    <>
      {points.length > 1 && (
        <Box sx={{ mb: 2 }}>
          <NetWorthChart history={points} height={170} label={owed ? 'owed' : 'balance'} />
        </Box>
      )}
      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Date</TableCell>
              <TableCell align="right">{owed ? 'Owed' : 'Balance'}</TableCell>
              <TableCell align="right">
                <Tooltip title="Compared with what the app expected: the balance before plus the expenses and transfers recorded in between. The difference moved without being recorded (cash spent, interest, charges…).">
                  <span style={{ cursor: 'help', borderBottom: '1px dotted' }}>Unrecorded</span>
                </Tooltip>
              </TableCell>
              <TableCell padding="checkbox" />
            </TableRow>
          </TableHead>
          <TableBody>
            {entries.map((entry) => {
              const diff = entry.expected === null ? null : Math.round((entry.balance - entry.expected) * 100) / 100;
              return (
                <TableRow key={entry.asOf} hover>
                  <TableCell>
                    {formatDate(entry.asOf)}
                    {entry.note && (
                      <Typography variant="caption" color="text.secondary" component="div">
                        {entry.note}
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
                    {formatCurrency(entry.balance)}
                  </TableCell>
                  <TableCell
                    align="right"
                    sx={{ whiteSpace: 'nowrap', color: diff ? 'warning.main' : 'text.secondary' }}
                    title={entry.expected === null ? undefined : `Expected ${formatCurrency(entry.expected)}`}
                  >
                    {diff === null ? 'First' : diff === 0 ? 'Matches' : signed(diff)}
                  </TableCell>
                  <TableCell padding="checkbox">
                    <Tooltip title={entries.length === 1 ? 'Its only balance' : 'Delete this balance'}>
                      <span>
                        <IconButton
                          size="small"
                          aria-label={`Delete the balance of ${formatDate(entry.asOf)}`}
                          disabled={entries.length === 1 || busy !== null}
                          onClick={() => onDelete(entry)}
                        >
                          <DeleteOutlined fontSize="small" />
                        </IconButton>
                      </span>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
    </>
  );
}
