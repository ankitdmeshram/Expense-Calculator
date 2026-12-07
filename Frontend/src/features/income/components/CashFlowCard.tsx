import { Link as RouterLink } from 'react-router';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { DateRange } from '@/shared/types/common';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import { useIncomeSummary } from '../hooks/useIncomeSummary';

interface CashFlowCardProps {
  range: DateRange;
  /** What was spent in `range`; null while it loads. */
  spent: number | null;
  /** Spending is narrowed by a filter: income can't be compared with it. */
  filtered?: boolean;
  /** The Income page (routes belong to the app). */
  incomePath: string;
  /** Changes force a reload. */
  reloadToken?: number;
}

function Figure({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="caption" color="text.secondary" component="div" noWrap>
        {label}
      </Typography>
      <Typography variant="subtitle1" component="p" sx={{ fontWeight: 700, color, lineHeight: 1.3 }} noWrap>
        {value}
      </Typography>
    </Box>
  );
}

/** Dashboard card: income vs spending in the period, what was saved, and the savings rate. */
export function CashFlowCard({ range, spent, filtered, incomePath, reloadToken }: CashFlowCardProps) {
  const { data: summary } = useIncomeSummary(range, reloadToken);
  const income = summary?.total.amount ?? null;
  const saved = income !== null && spent !== null ? Math.round((income - spent) * 100) / 100 : null;
  const rate = saved !== null && income ? saved / income : null;
  const spentShare = income && spent !== null ? Math.min(1, spent / income) : 1;

  return (
    <Card sx={{ height: '100%', p: { xs: 2, sm: 2.5 }, display: 'flex', flexDirection: 'column' }}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start', mb: 1.5 }}>
        <Box>
          <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 600 }}>
            Cash flow
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Money in vs money out in this period
          </Typography>
        </Box>
        <Button size="small" component={RouterLink} to={incomePath}>
          Income
        </Button>
      </Stack>

      {income === null || spent === null ? (
        <Skeleton variant="rounded" height={140} />
      ) : filtered ? (
        <Stack spacing={1} sx={{ flex: 1, justifyContent: 'center' }}>
          <Figure label="Income" value={formatCurrency(income)} color="success.main" />
          <Typography variant="body2" color="text.secondary">
            Spending is filtered, so it isn’t compared with income. Clear the filter to see what you saved.
          </Typography>
        </Stack>
      ) : income === 0 ? (
        <Stack spacing={1.5} sx={{ flex: 1, alignItems: 'flex-start', justifyContent: 'center', py: 1 }}>
          <Figure label="Spent" value={formatCurrency(spent)} />
          <Typography variant="body2" color="text.secondary">
            No income recorded in this period. Add your salary and other income to see how much you save.
          </Typography>
          <Button variant="outlined" size="small" component={RouterLink} to={incomePath}>
            Add income
          </Button>
        </Stack>
      ) : (
        <>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 1.5 }}>
            <Figure label="Income" value={formatCurrency(income)} color="success.main" />
            <Figure label="Spent" value={formatCurrency(spent)} />
            <Figure
              label={saved! >= 0 ? 'Saved' : 'Overspent'}
              value={formatCurrency(Math.abs(saved!))}
              color={saved! >= 0 ? undefined : 'error.main'}
            />
          </Box>
          {/* Income as a bar: the spent part, and the rest kept. */}
          <Box
            role="img"
            aria-label={`Spent ${Math.round(spentShare * 100)}% of income`}
            sx={{ display: 'flex', height: 12, borderRadius: 6, overflow: 'hidden', mt: 2, bgcolor: 'action.hover' }}
          >
            <Box sx={{ width: `${spentShare * 100}%`, bgcolor: saved! >= 0 ? 'primary.main' : 'error.main' }} />
            <Box sx={{ flex: 1, bgcolor: 'success.main', opacity: 0.8 }} />
          </Box>
          <Stack direction="row" sx={{ justifyContent: 'space-between', mt: 0.75, gap: 1 }}>
            <Typography variant="caption" color="text.secondary">
              Spent {Math.round((spent / income) * 100)}% of income
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {summary!.total.count} {summary!.total.count === 1 ? 'income entry' : 'income entries'}
            </Typography>
          </Stack>
          <Typography
            variant="body2"
            sx={{ mt: 'auto', pt: 2, fontWeight: 600, color: rate! >= 0 ? 'success.main' : 'error.main' }}
          >
            {rate! >= 0
              ? `Savings rate ${Math.round(rate! * 100)}%: the part of income you kept`
              : `You spent ${formatCurrency(-saved!)} more than came in`}
          </Typography>
        </>
      )}
    </Card>
  );
}
