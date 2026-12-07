import { Fragment, useEffect, useMemo, useRef } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import { useQuery } from '@/shared/hooks/useQuery';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import { formatDate } from '@/shared/utils/formatDate';
import { loanService } from '../services/loanService';
import type { Loan, LoanMovement } from '../types/loan.types';
import { flexiSchedule } from '../utils/flexiSchedule';
import { monthYear, rateLabel, tenureLabel } from '../utils/loans';

interface FlexiScheduleDialogProps {
  /** The flexi loan to show; null keeps the dialog closed. */
  loan: Loan | null;
  onClose: () => void;
}

/**
 * A flexi loan's repayment schedule, like the lender's RPS: every due with its interest, principal, what is owed
 * after it and the limit after it. Opens at the next due.
 */
export function FlexiScheduleDialog({ loan, onClose }: FlexiScheduleDialogProps) {
  const fullScreen = useMediaQuery(useTheme().breakpoints.down('sm'));
  return (
    <Dialog open={!!loan} onClose={onClose} fullScreen={fullScreen} maxWidth="md" fullWidth scroll="paper">
      {loan?.flexi && <Schedule key={loan.id} loan={loan} onClose={onClose} />}
    </Dialog>
  );
}

const hideOnPhone = { display: { xs: 'none', sm: 'table-cell' } } as const;

/** A withdrawal or repayment, shown in the period of the due it falls before. */
function MovementRow({ m }: { m: LoanMovement }) {
  const withdrawn = m.kind === 'withdrawal';
  const sign = withdrawn ? 1 : -1;
  const label = [withdrawn ? 'Withdrawn' : 'Repaid', m.account?.name, m.note].filter(Boolean).join(' · ');
  return (
    <TableRow sx={{ bgcolor: 'action.hover', '& td': { borderBottomStyle: 'dashed' } }}>
      <TableCell sx={{ color: 'text.secondary' }}>{withdrawn ? '↑' : '↓'}</TableCell>
      <TableCell>{formatDate(m.date)}</TableCell>
      <TableCell align="right" sx={hideOnPhone}>
        {formatCurrency(m.usedAfter - sign * m.amount)}
      </TableCell>
      <TableCell align="right" sx={{ fontWeight: 600, color: withdrawn ? 'warning.main' : 'success.main' }}>
        {withdrawn ? '+' : '−'}
        {formatCurrency(m.amount)}
      </TableCell>
      <TableCell sx={hideOnPhone} />
      <TableCell sx={hideOnPhone} />
      <TableCell align="right">{formatCurrency(m.usedAfter)}</TableCell>
      <TableCell sx={hideOnPhone} />
      <TableCell>
        <Typography
          variant="caption"
          color="text.secondary"
          title={label}
          noWrap
          sx={{ display: 'block', maxWidth: { xs: 90, sm: 130 } }}
        >
          {label}
        </Typography>
      </TableCell>
    </TableRow>
  );
}

function Schedule({ loan, onClose }: { loan: Loan; onClose: () => void }) {
  const flexi = loan.flexi!;
  const moves = useQuery(`loanMoves:${loan.id}:${loan.outstanding}:${loan.instalmentsPaid}`, (signal) =>
    loanService.movements(loan.id, signal),
  );
  const rows = useMemo(
    () => (moves.data ? flexiSchedule(loan, moves.data, loan.instalmentsPaid) : []),
    [loan, moves.data],
  );
  const nextRef = useRef<HTMLTableRowElement>(null);

  // Scroll the next due into view (under the sticky header) once the rows are there.
  useEffect(() => {
    if (!rows.length) return;
    const id = requestAnimationFrame(() => nextRef.current?.scrollIntoView({ block: 'center' }));
    return () => cancelAnimationFrame(id);
  }, [rows.length]);

  const ahead = rows.filter((r) => !r.earlier && r.number > loan.instalmentsPaid);
  const facts: [string, string][] = [
    ['Limit', formatCurrency(loan.principal)],
    ['Used', formatCurrency(flexi.used)],
    ['Interest', `${rateLabel(loan.annualRate)} · ${tenureLabel(loan.tenureMonths)}`],
    [
      loan.instalmentsPaid < loan.interestOnlyMonths ? 'EMI after interest-only' : 'EMI',
      flexi.emi > 0 ? formatCurrency(flexi.emi) : '—',
    ],
    ['Interest still to pay', formatCurrency(ahead.reduce((sum, r) => sum + r.interest, 0))],
    ['Last due', monthYear(loan.endDate)],
  ];

  return (
    <>
      <DialogTitle sx={{ pb: 1 }}>
        {loan.name}
        <Typography variant="body2" color="text.secondary">
          Repayment schedule · {loan.instalmentsPaid} of {loan.instalments} dues paid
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
      {/* The table scrolls inside the dialog, so its header stays put. */}
      <DialogContent dividers sx={{ p: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        {moves.error ? (
          <Alert severity="error" sx={{ m: 2 }}>
            {moves.error}
          </Alert>
        ) : !moves.data ? (
          <Skeleton variant="rounded" height={240} sx={{ m: 2 }} />
        ) : (
          <TableContainer sx={{ flex: 1, minHeight: 0 }}>
            <Table
              size="small"
              stickyHeader
              aria-label="Repayment schedule"
              sx={{ '& th, & td': { px: { xs: 1, sm: 1.5 }, whiteSpace: 'nowrap' } }}
            >
              <TableHead>
                <TableRow>
                  <TableCell>#</TableCell>
                  <TableCell>Date</TableCell>
                  <TableCell align="right" sx={hideOnPhone}>
                    Owed before
                  </TableCell>
                  <TableCell align="right">Due</TableCell>
                  <TableCell align="right" sx={hideOnPhone}>
                    Principal
                  </TableCell>
                  <TableCell align="right" sx={hideOnPhone}>
                    Interest
                  </TableCell>
                  <TableCell align="right">Owed after</TableCell>
                  <TableCell align="right" sx={hideOnPhone}>
                    Limit after
                  </TableCell>
                  <TableCell sx={{ width: { sm: 80 } }} />
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map((r, i) => {
                  // Withdrawals and repayments since the previous due (oldest first).
                  const since = i > 0 ? rows[i - 1].date : '';
                  const between = (moves.data ?? [])
                    .filter(
                      (m) => (m.kind === 'withdrawal' || m.kind === 'repayment') && m.date > since && m.date <= r.date,
                    )
                    .sort((a, b) => a.date.localeCompare(b.date));
                  const isNext = !loan.completed && r.number === loan.instalmentsPaid + 1;
                  const paid = r.number <= loan.instalmentsPaid;
                  const money = (n: number) => (r.earlier ? '—' : formatCurrency(n));
                  return (
                    <Fragment key={r.number}>
                      {between.map((m) => (
                        <MovementRow key={m.id} m={m} />
                      ))}
                      <TableRow
                        ref={isNext ? nextRef : undefined}
                        selected={isNext}
                        sx={{ '& td': { color: paid ? 'text.secondary' : undefined } }}
                      >
                        <TableCell>{r.number}</TableCell>
                        <TableCell>{formatDate(r.date)}</TableCell>
                        <TableCell align="right" sx={hideOnPhone}>
                          {money(r.opening)}
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 600 }}>
                          {money(r.amount)}
                        </TableCell>
                        <TableCell align="right" sx={hideOnPhone}>
                          {money(r.principal)}
                        </TableCell>
                        <TableCell align="right" sx={hideOnPhone}>
                          {money(r.interest)}
                        </TableCell>
                        <TableCell align="right">{money(r.closing)}</TableCell>
                        <TableCell align="right" sx={hideOnPhone}>
                          {formatCurrency(r.limit)}
                        </TableCell>
                        <TableCell>
                          {isNext ? (
                            <Chip size="small" color="primary" label="Next" />
                          ) : paid ? (
                            <Typography variant="caption" color="text.secondary">
                              {r.earlier ? 'Earlier' : 'Paid'}
                            </Typography>
                          ) : null}
                        </TableCell>
                      </TableRow>
                    </Fragment>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </DialogContent>
      <DialogActions>
        <Typography variant="caption" color="text.secondary" sx={{ flex: 1, px: 2 }}>
          Withdrawals and repayments sit above the due they count towards. Dues ahead assume nothing more is withdrawn
          or repaid.
        </Typography>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </>
  );
}
