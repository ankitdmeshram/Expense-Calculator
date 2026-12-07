import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import LinearProgress from '@mui/material/LinearProgress';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import TableRowsOutlined from '@mui/icons-material/TableRowsOutlined';
import { dueInfo, relativeDue } from '@/shared/utils/dueDates';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import { formatDate } from '@/shared/utils/formatDate';
import type { Loan } from '../types/loan.types';
import { LOAN_TYPES, monthYear, rateLabel } from '../utils/loans';
import { LoanMenu } from './LoanMenu';

const TONE_COLOR = { overdue: 'error.main', soon: 'warning.main', later: undefined } as const;

const pct = (part: number, whole: number) => (whole > 0 ? Math.min(100, Math.max(0, (part / whole) * 100)) : 0);

interface LoanCardProps {
  loan: Loan;
  today: string;
  onPay: () => void;
  onSchedule: () => void;
  onEdit: () => void;
  onUndo: () => void;
  onDelete: () => void;
}

/** One small labelled number in the card's facts row. */
function Fact({ label, value, sub, color }: { label: string; value: string; sub?: string; color?: string }) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="caption" color="text.secondary" component="div" noWrap>
        {label}
      </Typography>
      <Typography variant="body2" sx={{ fontWeight: 600, color }} noWrap>
        {value}
      </Typography>
      {sub && (
        <Typography variant="caption" component="div" sx={{ color: color ?? 'text.secondary', lineHeight: 1.3 }}>
          {sub}
        </Typography>
      )}
    </Box>
  );
}

/**
 * A loan at a glance: what's left to repay and how far along it is, then the EMI, the next EMI and the last one,
 * with "Mark paid" for the next EMI. Repaid loans keep the card, without the actions.
 */
export function LoanCard({ loan, today, onPay, onSchedule, onEdit, onUndo, onDelete }: LoanCardProps) {
  const due = dueInfo(loan.nextDueDate, today);
  const urgent = !loan.completed && due.tone !== 'later';
  const repaid = pct(loan.principalPaid, loan.amountLent);
  const interestLeft = Math.round((loan.totalInterest - loan.interestPaid) * 100) / 100;
  const TypeIcon = LOAN_TYPES[loan.type].icon;
  const accent = loan.completed ? 'success.main' : due.tone === 'overdue' ? 'error.main' : undefined;

  return (
    <Card
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        // A thin coloured edge for loans that need attention (overdue) or are done.
        borderTop: 3,
        borderTopColor: accent ?? 'transparent',
      }}
    >
      <Box sx={{ p: 2, pb: 1.5 }}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
          <Avatar sx={{ width: 40, height: 40, bgcolor: alpha(loan.category.color, 0.16), color: loan.category.color }}>
            <TypeIcon />
          </Avatar>
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography sx={{ fontWeight: 600 }} noWrap>
              {loan.name}
            </Typography>
            <Typography variant="body2" color="text.secondary" noWrap>
              {LOAN_TYPES[loan.type].label} · {rateLabel(loan.annualRate)}
              {loan.account && ` · from ${loan.account.name}`}
            </Typography>
          </Box>
          {loan.completed ? (
            <Chip size="small" color="success" variant="outlined" label="Repaid" />
          ) : (
            urgent && (
              <Chip
                size="small"
                color={due.tone === 'overdue' ? 'error' : 'warning'}
                label={due.tone === 'overdue' ? 'Overdue' : 'Due soon'}
              />
            )
          )}
          <LoanMenu loan={loan} onSchedule={onSchedule} onEdit={onEdit} onUndo={onUndo} onDelete={onDelete} />
        </Stack>

        <Stack direction="row" sx={{ alignItems: 'baseline', justifyContent: 'space-between', mt: 2, gap: 1 }}>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="h6" component="p" sx={{ fontWeight: 700, lineHeight: 1.2 }} noWrap>
              {formatCurrency(loan.completed ? loan.amountLent : loan.outstanding)}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {loan.completed ? 'borrowed and repaid' : `outstanding of ${formatCurrency(loan.amountLent)}`}
            </Typography>
          </Box>
          <Tooltip
            title={`${formatCurrency(loan.principalPaid)} of the ${formatCurrency(loan.amountLent)} lent is repaid. Early EMIs are mostly interest, so this trails the EMI count.`}
          >
            <Typography variant="body2" sx={{ fontWeight: 600, cursor: 'help', flexShrink: 0 }}>
              {Math.floor(repaid)}% repaid
            </Typography>
          </Tooltip>
        </Stack>

        <LinearProgress
          variant="determinate"
          value={repaid}
          color={loan.completed ? 'success' : 'primary'}
          sx={{ height: 8, borderRadius: 4, my: 1 }}
        />
        <Stack direction="row" sx={{ justifyContent: 'space-between', gap: 1 }}>
          <Typography variant="caption" color="text.secondary" noWrap>
            {loan.instalmentsPaid} of {loan.instalments} EMIs paid
          </Typography>
          {!loan.completed && interestLeft > 0 && (
            <Typography variant="caption" color="text.secondary" noWrap>
              {formatCurrency(interestLeft)} interest to go
            </Typography>
          )}
        </Stack>
      </Box>

      <Divider />
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 1.5, px: 2, py: 1.5 }}>
        <Fact label="EMI" value={formatCurrency(loan.nextAmount ?? loan.emi)} sub="per month" />
        {loan.completed ? (
          <Fact label="Last EMI" value={formatDate(loan.endDate)} />
        ) : (
          <Fact
            label="Next EMI"
            value={formatDate(loan.nextDueDate)}
            sub={relativeDue(loan.nextDueDate, today)}
            color={TONE_COLOR[due.tone]}
          />
        )}
        <Fact
          label={loan.completed ? 'Total interest' : 'Ends'}
          value={loan.completed ? formatCurrency(loan.totalInterest) : monthYear(loan.endDate)}
          sub={loan.completed ? undefined : `${loan.instalments - loan.instalmentsPaid} EMIs left`}
        />
      </Box>

      <Divider sx={{ mt: 'auto' }} />
      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', px: 1, py: 1 }}>
        <Button size="small" startIcon={<TableRowsOutlined />} onClick={onSchedule}>
          Schedule
        </Button>
        {!loan.completed && (
          <Button
            size="small"
            variant={urgent ? 'contained' : 'outlined'}
            color={due.tone === 'overdue' ? 'error' : 'primary'}
            disableElevation
            onClick={onPay}
            sx={{ mr: 1 }}
          >
            Mark paid
          </Button>
        )}
      </Stack>
    </Card>
  );
}
