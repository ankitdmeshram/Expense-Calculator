import { useEffect, useMemo, useRef } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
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
import { formatCurrency } from '@/shared/utils/formatCurrency';
import { formatDate } from '@/shared/utils/formatDate';
import type { Loan } from '../types/loan.types';
import { loanSchedule, monthYear, rateLabel, tenureLabel } from '../utils/loans';

interface LoanScheduleDialogProps {
  /** The loan to show; null keeps the dialog closed. */
  loan: Loan | null;
  onClose: () => void;
}

/** Every EMI of a loan: date, principal, interest, balance left, and which are paid. Opens at the next one. */
export function LoanScheduleDialog({ loan, onClose }: LoanScheduleDialogProps) {
  const fullScreen = useMediaQuery(useTheme().breakpoints.down('sm'));
  const rows = useMemo(() => (loan ? loanSchedule(loan) : []), [loan]);
  const nextRef = useRef<HTMLTableRowElement>(null);

  // Scroll the next EMI into view (under the sticky header) once the rows are there.
  useEffect(() => {
    if (!loan) return;
    const id = requestAnimationFrame(() => nextRef.current?.scrollIntoView({ block: 'center' }));
    return () => cancelAnimationFrame(id);
  }, [loan]);

  const facts: [string, string][] = loan
    ? [
        ['Sanctioned', formatCurrency(loan.principal)],
        ...(loan.undisbursed > 0
          ? ([
              ['Disbursed', formatCurrency(loan.amountLent)],
              ['Yet to disburse', formatCurrency(loan.undisbursed)],
            ] as [string, string][])
          : []),
        ['Interest', `${rateLabel(loan.annualRate)} · ${tenureLabel(loan.tenureMonths)}`],
        ['EMI', formatCurrency(loan.emi)],
        ['Total interest', formatCurrency(loan.totalInterest)],
        ['Outstanding', formatCurrency(loan.outstanding)],
        ['Last EMI', monthYear(loan.endDate)],
      ]
    : [];

  const paidBefore = (n: number) => loan && n <= loan.instalmentsPaid;
  // The first EMI tracked here; EMIs before it were paid outside the app.
  const firstTracked = loan ? rows.findIndex((r) => r.date >= loan.startDate) : -1;
  const trackedFrom = firstTracked === -1 ? Infinity : firstTracked + 1;

  return (
    <Dialog open={!!loan} onClose={onClose} fullScreen={fullScreen} maxWidth="md" fullWidth scroll="paper">
      <DialogTitle sx={{ pb: 1 }}>
        {loan?.name}
        <Typography variant="body2" color="text.secondary">
          Repayment schedule · {loan?.instalmentsPaid} of {loan?.instalments} EMIs paid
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
        <TableContainer sx={{ flex: 1, minHeight: 0 }}>
          <Table
            size="small"
            stickyHeader
            aria-label="Repayment schedule"
            sx={{ '& th, & td': { px: { xs: 1, sm: 2 }, whiteSpace: 'nowrap' } }}
          >
            <TableHead>
              <TableRow>
                <TableCell>#</TableCell>
                <TableCell>Date</TableCell>
                <TableCell align="right">EMI</TableCell>
                <TableCell align="right" sx={{ display: { xs: 'none', sm: 'table-cell' } }}>
                  Principal
                </TableCell>
                <TableCell align="right" sx={{ display: { xs: 'none', sm: 'table-cell' } }}>
                  Interest
                </TableCell>
                <TableCell align="right">Balance</TableCell>
                <TableCell sx={{ width: { sm: 110 } }} />
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((r) => {
                const isNext = loan && r.number === loan.instalmentsPaid + 1;
                const paid = paidBefore(r.number);
                return (
                  <TableRow
                    key={r.number}
                    ref={isNext ? nextRef : undefined}
                    selected={!!isNext}
                    sx={{ '& td': { color: paid ? 'text.secondary' : undefined } }}
                  >
                    <TableCell>{r.number}</TableCell>
                    <TableCell>{formatDate(r.date)}</TableCell>
                    <TableCell align="right">{formatCurrency(r.payment)}</TableCell>
                    <TableCell align="right" sx={{ display: { xs: 'none', sm: 'table-cell' } }}>
                      {formatCurrency(r.principal)}
                    </TableCell>
                    <TableCell align="right" sx={{ display: { xs: 'none', sm: 'table-cell' } }}>
                      {formatCurrency(r.interest)}
                    </TableCell>
                    <TableCell align="right">{formatCurrency(r.balance)}</TableCell>
                    <TableCell>
                      {isNext ? (
                        <Chip size="small" color="primary" label="Next" />
                      ) : paid ? (
                        <Typography variant="caption" color="text.secondary">
                          {r.number >= trackedFrom ? 'Paid' : 'Earlier'}
                        </Typography>
                      ) : null}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      </DialogContent>
      <DialogActions>
        <Typography variant="caption" color="text.secondary" sx={{ flex: 1, px: 2 }}>
          “Earlier”: paid before you started tracking this loan here.
        </Typography>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}
