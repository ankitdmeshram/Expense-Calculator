import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import DeleteOutlined from '@mui/icons-material/DeleteOutlined';
import { useQuery } from '@/shared/hooks/useQuery';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import { formatDate } from '@/shared/utils/formatDate';
import { getErrorMessage } from '@/shared/utils/getErrorMessage';
import { accountService } from '../services/accountService';
import type { Account, BalanceEntry } from '../types/account.types';
import { ACCOUNT_TYPES } from '../utils/accounts';
import { AccountAvatar } from './AccountAvatar';
import { NetWorthChart } from './NetWorthChart';

interface AccountHistoryDialogProps {
  account: Account | null;
  onClose: () => void;
  onUpdate: (account: Account) => void;
  /** A balance was deleted: the page's numbers change. */
  onChanged: () => void;
}

/** Every balance entered for an account: a line over time and a table, newest first. */
export function AccountHistoryDialog({ account, onClose, onUpdate, onChanged }: AccountHistoryDialogProps) {
  const fullScreen = useMediaQuery(useTheme().breakpoints.down('sm'));
  return (
    <Dialog open={!!account} onClose={onClose} fullScreen={fullScreen} maxWidth="sm" fullWidth>
      {account && <History account={account} onClose={onClose} onUpdate={onUpdate} onChanged={onChanged} />}
    </Dialog>
  );
}

function History({ account, onClose, onUpdate, onChanged }: AccountHistoryDialogProps & { account: Account }) {
  const { data, error, refetch } = useQuery(`balances:${account.id}`, (signal) =>
    accountService.balances(account.id, signal),
  );
  const [deleting, setDeleting] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const owed = account.kind === 'liability';

  const remove = async (entry: BalanceEntry) => {
    setDeleting(entry.asOf);
    setDeleteError(null);
    try {
      await accountService.deleteBalance(account.id, entry.asOf);
      refetch();
      onChanged();
    } catch (err) {
      setDeleteError(getErrorMessage(err));
    } finally {
      setDeleting(null);
    }
  };

  // Oldest first for the chart; the chart shows the balance as "net worth" of this one account.
  const points = data
    ? [...data].reverse().map((e) => ({
        date: e.asOf,
        assets: owed ? 0 : e.balance,
        liabilities: owed ? e.balance : 0,
        netWorth: e.balance,
      }))
    : [];

  return (
    <>
      <DialogTitle component="div">
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
          <AccountAvatar type={account.type} />
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="h6" component="h2" noWrap>
              {account.name}
            </Typography>
            <Typography variant="body2" color="text.secondary" noWrap>
              {[ACCOUNT_TYPES[account.type].label, account.institution].filter(Boolean).join(' · ')}
              {account.archivedAt && ` · archived ${formatDate(account.archivedAt.slice(0, 10))}`}
            </Typography>
          </Box>
        </Stack>
      </DialogTitle>
      <DialogContent>
        {(error || deleteError) && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {deleteError ?? error}
          </Alert>
        )}
        {account.note && (
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {account.note}
          </Typography>
        )}
        {!data ? (
          <Skeleton variant="rounded" height={200} />
        ) : (
          <>
            {points.length > 1 && (
              <Box sx={{ mb: 2 }}>
                <NetWorthChart history={points} height={180} label={owed ? 'owed' : 'balance'} />
              </Box>
            )}
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Date</TableCell>
                    <TableCell align="right">{owed ? 'Owed' : 'Balance'}</TableCell>
                    <TableCell align="right">Change</TableCell>
                    <TableCell padding="checkbox" />
                  </TableRow>
                </TableHead>
                <TableBody>
                  {data.map((entry, i) => {
                    const before = data[i + 1];
                    const change = before ? Math.round((entry.balance - before.balance) * 100) / 100 : null;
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
                          sx={{
                            whiteSpace: 'nowrap',
                            color: change ? (change > 0 !== owed ? 'success.main' : 'error.main') : 'text.secondary',
                          }}
                        >
                          {change === null
                            ? '—'
                            : change === 0
                              ? 'No change'
                              : `${change > 0 ? '+' : '−'}${formatCurrency(Math.abs(change))}`}
                        </TableCell>
                        <TableCell padding="checkbox">
                          <Tooltip title={data.length === 1 ? 'Its only balance' : 'Delete this balance'}>
                            <span>
                              <IconButton
                                size="small"
                                aria-label={`Delete the balance of ${formatDate(entry.asOf)}`}
                                disabled={data.length === 1 || deleting !== null}
                                onClick={() => void remove(entry)}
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
