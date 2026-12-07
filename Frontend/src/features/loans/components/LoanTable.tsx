import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
import Divider from '@mui/material/Divider';
import LinearProgress from '@mui/material/LinearProgress';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import { dueInfo, relativeDue } from '@/shared/utils/dueDates';
import { formatCompactCurrency, formatCurrency, formatWholeCurrency } from '@/shared/utils/formatCurrency';
import { formatDate } from '@/shared/utils/formatDate';
import type { Loan } from '../types/loan.types';
import { LOAN_TYPES, monthYear, rateLabel } from '../utils/loans';
import { LoanMenu } from './LoanMenu';

const TONE_COLOR = { overdue: 'error.main', soon: 'warning.main', later: 'text.secondary' } as const;

/** For the tight line under the progress bar: whole rupees ("₹11,836"), lakhs and up short ("₹24L"). */
const short = (n: number) => (n >= 100_000 ? formatCompactCurrency(n) : formatWholeCurrency(n));

const pct = (part: number, whole: number) => (whole > 0 ? Math.min(100, Math.max(0, (part / whole) * 100)) : 0);

/**
 * One grid for the header and every row, so the columns line up: Loan and Repaid share the free space (Loan more),
 * Next EMI, EMI and the actions are fixed and narrow so nothing floats apart on wide screens.
 * (Only used from "lg" up, so "xs" here is really "lg".)
 */
const ROW_GRID = {
  display: 'grid',
  alignItems: 'center',
  columnGap: 2.5,
  px: 2,
  gridTemplateColumns: {
    xs: 'minmax(0, 1.3fr) minmax(0, 1fr) 130px 130px 136px',
    // Very wide screens: the progress bar stops growing; the extra room goes to the loan's name.
    xl: 'minmax(0, 1fr) 280px 150px 150px 136px',
  },
} as const;

export interface LoanActions {
  onPay: (loan: Loan) => void;
  onSchedule: (loan: Loan) => void;
  onEdit: (loan: Loan) => void;
  onUndo: (loan: Loan) => void;
  onDelete: (loan: Loan) => void;
  onWithdraw: (loan: Loan) => void;
  onRepay: (loan: Loan) => void;
  /** Flexi loans: the repayment schedule. */
  onPlan: (loan: Loan) => void;
}

interface LoanTableProps extends LoanActions {
  loans: Loan[];
  today: string;
}

/** Desktop list of loans: one aligned row each. (Smaller screens use LoanCard instead.) */
export function LoanTable({ loans, today, ...actions }: LoanTableProps) {
  return (
    <>
      <Box
        sx={{
          ...ROW_GRID,
          py: 1,
          bgcolor: 'action.hover',
          typography: 'caption',
          fontWeight: 600,
          color: 'text.secondary',
          textTransform: 'uppercase',
          letterSpacing: 0.5,
        }}
      >
        <Box>Loan</Box>
        <Box>Progress</Box>
        <Box>Next due</Box>
        <Box sx={{ textAlign: 'right' }}>Per month</Box>
        <Box />
      </Box>
      <Stack divider={<Divider />}>
        {loans.map((loan) => (
          <LoanRow key={loan.id} loan={loan} today={today} {...actions} />
        ))}
      </Stack>
    </>
  );
}

function LoanRow({
  loan,
  today,
  onPay,
  onSchedule,
  onEdit,
  onUndo,
  onDelete,
  onWithdraw,
  onRepay,
  onPlan,
}: LoanActions & { loan: Loan; today: string }) {
  const flexi = loan.flexi;
  const due = dueInfo(loan.nextDueDate, today);
  const urgent = !loan.completed && due.tone !== 'later';
  const repaid = pct(loan.principalPaid, loan.amountLent);
  const interestLeft = Math.round((loan.totalInterest - loan.interestPaid) * 100) / 100;
  const TypeIcon = LOAN_TYPES[loan.type].icon;

  return (
    <Box sx={{ ...ROW_GRID, py: 1.75 }}>
      {/* Loan */}
      <ButtonBase
        onClick={() => onSchedule(loan)}
        aria-label={`${flexi ? 'Statement' : 'Repayment schedule'} of ${loan.name}`}
        sx={{ justifyContent: 'flex-start', textAlign: 'left', borderRadius: 1, minWidth: 0 }}
      >
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', minWidth: 0 }}>
          <Avatar sx={{ width: 40, height: 40, bgcolor: alpha(loan.category.color, 0.16), color: loan.category.color }}>
            <TypeIcon />
          </Avatar>
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontWeight: 600 }} noWrap>
              {loan.name}
            </Typography>
            <Typography variant="body2" color="text.secondary" noWrap>
              {flexi ? 'Flexi' : LOAN_TYPES[loan.type].label} · {rateLabel(loan.annualRate)}
              {loan.account && ` · ${flexi ? '' : 'from '}${loan.account.name}`}
            </Typography>
          </Box>
        </Stack>
      </ButtonBase>

      {/* Progress: extra room on the right so the bar doesn't run into the next column. */}
      {flexi ? (
        <Box sx={{ minWidth: 0, pr: { xs: 2, xl: 5 } }}>
          <Stack direction="row" sx={{ justifyContent: 'space-between', gap: 1 }}>
            <Typography variant="caption" color="text.secondary" noWrap>
              {short(flexi.used)} used
            </Typography>
            <Typography variant="caption" sx={{ fontWeight: 600, color: 'success.main' }} noWrap>
              {short(flexi.available)} free
            </Typography>
          </Stack>
          <LinearProgress
            variant="determinate"
            value={pct(flexi.used, flexi.limit || loan.principal)}
            sx={{ height: 6, borderRadius: 3, my: 0.5 }}
          />
          <Typography
            variant="caption"
            color="text.secondary"
            component="div"
            noWrap
            title={`Limit now ${formatCurrency(flexi.limit)}; after the next due ${formatCurrency(flexi.nextLimit)}`}
          >
            Limit {short(flexi.limit)}
            {!loan.completed && flexi.nextLimit < flexi.limit && ` → ${short(flexi.nextLimit)} next`}
          </Typography>
        </Box>
      ) : (
        <Box sx={{ minWidth: 0, pr: { xs: 2, xl: 5 } }}>
          <Stack direction="row" sx={{ justifyContent: 'space-between', gap: 1 }}>
            <Typography variant="caption" color="text.secondary" noWrap>
              {loan.instalmentsPaid} of {loan.instalments} EMIs
            </Typography>
            <Tooltip
              title={`${formatCurrency(loan.principalPaid)} of the ${formatCurrency(loan.amountLent)} lent is repaid. Early EMIs are mostly interest, so this trails the EMI count.`}
            >
              <Typography variant="caption" sx={{ fontWeight: 600, cursor: 'help' }} noWrap>
                {Math.floor(repaid)}% repaid
              </Typography>
            </Tooltip>
          </Stack>
          <LinearProgress
            variant="determinate"
            value={repaid}
            color={loan.completed ? 'success' : 'primary'}
            sx={{ height: 6, borderRadius: 3, my: 0.5 }}
          />
          <Stack direction="row" sx={{ justifyContent: 'space-between', gap: 1 }}>
            <Typography
              variant="caption"
              color="text.secondary"
              noWrap
              title={`${formatCurrency(loan.outstanding)} left`}
            >
              {loan.completed ? `Repaid ${short(loan.amountLent)}` : `${short(loan.outstanding)} left`}
            </Typography>
            {!loan.completed && interestLeft > 0 && (
              <Typography
                variant="caption"
                color="text.secondary"
                noWrap
                title={`${formatCurrency(interestLeft)} of interest still to pay`}
              >
                + {short(interestLeft)} interest
              </Typography>
            )}
          </Stack>
        </Box>
      )}

      {/* Next EMI */}
      <Box sx={{ minWidth: 0 }}>
        {loan.completed ? (
          <>
            <Typography variant="body2" sx={{ fontWeight: 500, color: 'success.main' }} noWrap>
              Repaid
            </Typography>
            <Typography variant="caption" color="text.secondary" component="div" noWrap>
              {formatDate(loan.endDate)}
            </Typography>
          </>
        ) : (
          <>
            <Typography variant="body2" sx={{ fontWeight: 500 }} noWrap>
              {formatDate(loan.nextDueDate)}
            </Typography>
            <Typography
              variant="caption"
              component="div"
              noWrap
              sx={{ color: TONE_COLOR[due.tone], fontWeight: urgent ? 600 : 400 }}
            >
              {relativeDue(loan.nextDueDate, today)}
            </Typography>
          </>
        )}
      </Box>

      {/* EMI (flexi: the next due, estimated) */}
      {flexi ? (
        <Box sx={{ textAlign: 'right', minWidth: 0, opacity: loan.completed ? 0.6 : 1 }}>
          <Typography sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{formatCurrency(loan.nextAmount ?? 0)}</Typography>
          <Typography
            variant="caption"
            color="text.secondary"
            component="div"
            noWrap
            title={`${formatCurrency(flexi.nextInterest)} interest + ${formatCurrency(flexi.nextPrincipal)} principal, on what is used today`}
          >
            {flexi.nextPrincipal > 0 ? 'est., with principal' : 'est., interest only'}
          </Typography>
        </Box>
      ) : (
        <Box sx={{ textAlign: 'right', minWidth: 0, opacity: loan.completed ? 0.6 : 1 }}>
          <Typography sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
            {formatCurrency(loan.nextAmount ?? loan.emi)}
            <Typography component="span" variant="body2" color="text.secondary">
              /mo
            </Typography>
          </Typography>
          <Typography variant="caption" color="text.secondary" component="div" noWrap>
            {loan.completed ? `of ${short(loan.amountLent)}` : `till ${monthYear(loan.endDate)}`}
          </Typography>
        </Box>
      )}

      {/* Actions */}
      <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', justifyContent: 'flex-end' }}>
        {!loan.completed && (
          <Button
            size="small"
            variant={urgent ? 'contained' : 'outlined'}
            color={due.tone === 'overdue' ? 'error' : 'primary'}
            disableElevation
            onClick={() => onPay(loan)}
            sx={{ whiteSpace: 'nowrap' }}
          >
            Mark paid
          </Button>
        )}
        <LoanMenu
          loan={loan}
          onSchedule={() => onSchedule(loan)}
          onEdit={() => onEdit(loan)}
          onUndo={() => onUndo(loan)}
          onDelete={() => onDelete(loan)}
          onWithdraw={() => onWithdraw(loan)}
          onRepay={() => onRepay(loan)}
          onPlan={() => onPlan(loan)}
        />
      </Stack>
    </Box>
  );
}
