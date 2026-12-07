import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import CallMadeOutlined from '@mui/icons-material/CallMadeOutlined';
import CallReceivedOutlined from '@mui/icons-material/CallReceivedOutlined';
import DeleteOutlined from '@mui/icons-material/DeleteOutlined';
import EventAvailableOutlined from '@mui/icons-material/EventAvailableOutlined';
import FlagOutlined from '@mui/icons-material/FlagOutlined';
import { useQuery } from '@/shared/hooks/useQuery';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import { formatDate } from '@/shared/utils/formatDate';
import { getErrorMessage } from '@/shared/utils/getErrorMessage';
import { loanService } from '../services/loanService';
import type { Loan, LoanMovement } from '../types/loan.types';
import { monthYear, rateLabel, tenureLabel } from '../utils/loans';

interface FlexiStatementDialogProps {
  /** The flexi loan to show; null keeps the dialog closed. */
  loan: Loan | null;
  onClose: () => void;
  onWithdraw: (loan: Loan) => void;
  onRepay: (loan: Loan) => void;
  /** A withdrawal or repayment was deleted. */
  onChanged: (loan: Loan) => void;
}

/** A flexi loan's statement: where it stands, then every movement with what was owed after it. */
export function FlexiStatementDialog(props: FlexiStatementDialogProps) {
  const fullScreen = useMediaQuery(useTheme().breakpoints.down('sm'));
  return (
    <Dialog open={!!props.loan} onClose={props.onClose} fullScreen={fullScreen} maxWidth="sm" fullWidth scroll="paper">
      {props.loan?.flexi && <Statement key={props.loan.id} {...props} loan={props.loan} />}
    </Dialog>
  );
}

const MOVEMENT = {
  opening: { icon: FlagOutlined, sign: 1 },
  withdrawal: { icon: CallMadeOutlined, sign: 1 },
  repayment: { icon: CallReceivedOutlined, sign: -1 },
  principal: { icon: EventAvailableOutlined, sign: -1 },
} as const;

const titleOf = (m: LoanMovement) =>
  m.kind === 'opening'
    ? 'Owed when tracking started'
    : m.kind === 'withdrawal'
      ? 'Withdrawn'
      : m.kind === 'repayment'
        ? 'Repaid'
        : `Principal of the due on ${formatDate(m.dueDate ?? m.date)}`;

function Statement({ loan, onClose, onWithdraw, onRepay, onChanged }: FlexiStatementDialogProps & { loan: Loan }) {
  const flexi = loan.flexi!;
  // Reloads whenever the loan changes (a withdrawal, a due paid…).
  const moves = useQuery(`loanMoves:${loan.id}:${loan.outstanding}:${loan.instalmentsPaid}`, (signal) =>
    loanService.movements(loan.id, signal),
  );
  const [busy, setBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const remove = async (m: LoanMovement) => {
    setBusy(m.id);
    setActionError(null);
    try {
      onChanged(await loanService.deleteMovement(loan.id, m.id));
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const facts: [string, string][] = [
    ['Used', formatCurrency(flexi.used)],
    ['Available', formatCurrency(flexi.available)],
    ['Limit now', formatCurrency(flexi.limit)],
    ['Interest', `${rateLabel(loan.annualRate)} · ${tenureLabel(loan.tenureMonths)}`],
    [
      loan.instalmentsPaid < loan.interestOnlyMonths ? 'EMI after interest-only' : 'EMI',
      flexi.emi > 0 ? formatCurrency(flexi.emi) : '—',
    ],
    ['Interest paid', formatCurrency(loan.interestPaid)],
    ['Last due', monthYear(loan.endDate)],
  ];
  const error = actionError ?? moves.error;

  return (
    <>
      <DialogTitle sx={{ pb: 1 }}>
        {loan.name}
        <Typography variant="body2" color="text.secondary">
          Flexi statement · {loan.instalmentsPaid} of {loan.instalments} dues paid
          {loan.interestOnlyMonths > 0 && ` · first ${loan.interestOnlyMonths} interest only`}
        </Typography>
      </DialogTitle>
      <Box sx={{ px: 3, pb: 2 }}>
        <Stack direction="row" useFlexGap sx={{ flexWrap: 'wrap', columnGap: 3, rowGap: 1 }}>
          {facts.map(([label, value]) => (
            <Box key={label}>
              <Typography variant="caption" color="text.secondary">
                {label}
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {value}
              </Typography>
            </Box>
          ))}
        </Stack>
      </Box>
      <Divider />
      <DialogContent sx={{ minHeight: 280 }}>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        {!moves.data ? (
          <Skeleton variant="rounded" height={200} />
        ) : (
          <Stack divider={<Divider />}>
            {moves.data.map((m) => {
              const { icon: Icon, sign } = MOVEMENT[m.kind];
              const deletable = m.kind === 'withdrawal' || m.kind === 'repayment';
              const detail = [
                formatDate(m.date),
                m.account && (sign > 0 ? `into ${m.account.name}` : `from ${m.account.name}`),
                m.note,
              ]
                .filter(Boolean)
                .join(' · ');
              return (
                <Stack key={m.id} direction="row" spacing={1.5} sx={{ alignItems: 'center', py: 1 }}>
                  <Avatar sx={{ width: 32, height: 32, bgcolor: 'action.hover', color: 'text.secondary' }}>
                    <Icon sx={{ fontSize: 18 }} />
                  </Avatar>
                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Typography variant="body2" sx={{ fontWeight: 500 }} noWrap>
                      {titleOf(m)}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" component="div" noWrap>
                      {detail}
                    </Typography>
                  </Box>
                  <Box sx={{ textAlign: 'right', flexShrink: 0 }}>
                    <Typography
                      variant="body2"
                      sx={{ fontWeight: 600, whiteSpace: 'nowrap', color: sign < 0 ? 'success.main' : 'text.primary' }}
                    >
                      {m.kind === 'opening' ? '' : sign > 0 ? '+' : '−'}
                      {formatCurrency(m.amount)}
                    </Typography>
                    <Tooltip title="Owed after this">
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        component="div"
                        sx={{ whiteSpace: 'nowrap' }}
                      >
                        {formatCurrency(m.usedAfter)}
                      </Typography>
                    </Tooltip>
                  </Box>
                  <Box sx={{ width: 34, flexShrink: 0 }}>
                    {deletable && (
                      <Tooltip title="Delete">
                        <IconButton
                          size="small"
                          aria-label={`Delete: ${titleOf(m)} ${formatCurrency(m.amount)} on ${formatDate(m.date)}`}
                          disabled={busy === m.id}
                          onClick={() => void remove(m)}
                        >
                          <DeleteOutlined fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                  </Box>
                </Stack>
              );
            })}
          </Stack>
        )}
        <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 2 }}>
          Each due you mark paid is an expense; the part of it that lowered what you owe shows here as principal. Undo a
          due from the loan’s menu.
        </Typography>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} sx={{ mr: 'auto' }}>
          Close
        </Button>
        {!loan.completed && (
          <>
            <Button variant="outlined" onClick={() => onRepay(loan)} disabled={flexi.used <= 0}>
              Repay
            </Button>
            <Button variant="contained" onClick={() => onWithdraw(loan)} disabled={flexi.available <= 0}>
              Withdraw
            </Button>
          </>
        )}
      </DialogActions>
    </>
  );
}
