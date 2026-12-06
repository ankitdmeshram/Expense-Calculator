import { useState } from 'react';
import { Link as RouterLink, useSearchParams } from 'react-router';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Grid from '@mui/material/Grid';
import LinearProgress from '@mui/material/LinearProgress';
import Typography from '@mui/material/Typography';
import AccountBalanceWalletOutlined from '@mui/icons-material/AccountBalanceWalletOutlined';
import CalendarTodayOutlined from '@mui/icons-material/CalendarTodayOutlined';
import EmojiEventsOutlined from '@mui/icons-material/EmojiEventsOutlined';
import ReceiptLongOutlined from '@mui/icons-material/ReceiptLongOutlined';
import { PageHeader } from '@/shared/components/PageHeader';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import { formatDate } from '@/shared/utils/formatDate';
import { CUSTOM_PERIOD_ID, resolvePeriod } from '../constants/periods';
import { useSpendingSummary } from '../hooks/useSpendingSummary';
import { daysInclusive } from '../utils/dateRange';
import { formatPercent } from '../utils/labels';
import { CategoryBreakdownChart } from './CategoryBreakdownChart';
import { ChangeChip } from './ChangeChip';
import { ChartCard } from './ChartCard';
import { RecentExpenses } from './RecentExpenses';
import { SpendingOverTimeChart } from './SpendingOverTimeChart';
import { PeriodSelect } from './PeriodSelect';
import { StatCard } from './StatCard';
import { WeekdayChart } from './WeekdayChart';

const CHART_HEIGHT = 280;

interface DashboardViewProps {
  /** Where "View all" / "Add expense" go (routes belong to the app, not this feature). */
  expensesPath: string;
}

/** Spending overview for a chosen period: headline numbers, charts and the latest expenses. */
export function DashboardView({ expensesPath }: DashboardViewProps) {
  // The period lives in the URL (?period=last-month, or ?period=custom&from=…&to=…),
  // so it survives reloads and can be shared.
  const [searchParams, setSearchParams] = useSearchParams();
  const [today] = useState(() => new Date());
  const period = resolvePeriod(searchParams, today);
  const { range } = period;

  const { data: summary, error, loading, refetch } = useSpendingSummary(range);
  const first = !summary; // first load: skeletons instead of charts
  const nothingInPeriod = summary?.total.count === 0;
  const topCategory = summary?.byCategory[0];

  const periodSelect = (
    <PeriodSelect
      periodId={period.id}
      range={range}
      onPresetChange={(id) => setSearchParams({ period: id }, { replace: true })}
      onCustomChange={({ from, to }) => setSearchParams({ period: CUSTOM_PERIOD_ID, from, to }, { replace: true })}
    />
  );

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle={`${formatDate(range.from)} – ${formatDate(range.to)} · ${daysInclusive(range.from, range.to)} days`}
        actions={periodSelect}
      />
      <LinearProgress sx={{ mb: 2, visibility: loading && !first ? 'visible' : 'hidden' }} />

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

      {nothingInPeriod && (
        <Alert
          severity="info"
          sx={{ mb: 2 }}
          action={
            <Button component={RouterLink} to={expensesPath} color="inherit" size="small">
              Add expense
            </Button>
          }
        >
          No expenses in this period. Pick another period above, or add one.
        </Alert>
      )}

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatCard
            label="Total spent"
            icon={<AccountBalanceWalletOutlined />}
            value={summary ? formatCurrency(summary.total.amount) : null}
            footer={summary && <ChangeChip current={summary.total.amount} previous={summary.previous.amount} />}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatCard
            label="Expenses"
            icon={<ReceiptLongOutlined />}
            value={summary ? summary.total.count.toLocaleString() : null}
            footer={
              summary &&
              `${summary.previous.count.toLocaleString()} in the previous ${daysInclusive(summary.from, summary.to)} days`
            }
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatCard
            label="Daily average"
            icon={<CalendarTodayOutlined />}
            value={summary ? formatCurrency(summary.total.dailyAverage) : null}
            footer="Total ÷ days in the period"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatCard
            label="Top category"
            icon={<EmojiEventsOutlined />}
            value={summary ? (topCategory?.category.name ?? '—') : null}
            footer={
              topCategory &&
              `${formatCurrency(topCategory.amount)} · ${formatPercent(topCategory.share * 100)} of spending`
            }
          />
        </Grid>

        <Grid size={{ xs: 12, lg: 7 }}>
          <ChartCard
            title="Spending over time"
            subtitle={summary ? `Per ${summary.granularity}` : undefined}
            height={CHART_HEIGHT}
            loading={first}
          >
            {summary && <SpendingOverTimeChart summary={summary} height={CHART_HEIGHT} />}
          </ChartCard>
        </Grid>
        <Grid size={{ xs: 12, lg: 5 }}>
          <ChartCard
            title="By category"
            height={CHART_HEIGHT}
            loading={first}
            emptyText={nothingInPeriod ? 'Nothing to show for this period' : null}
          >
            {summary && <CategoryBreakdownChart summary={summary} height={220} />}
          </ChartCard>
        </Grid>

        <Grid size={{ xs: 12, md: 6, lg: 5 }}>
          <ChartCard
            title="By day of the week"
            subtitle="Which days you spend the most"
            height={CHART_HEIGHT}
            loading={first}
            emptyText={nothingInPeriod ? 'Nothing to show for this period' : null}
          >
            {summary && <WeekdayChart summary={summary} height={CHART_HEIGHT} />}
          </ChartCard>
        </Grid>
        <Grid size={{ xs: 12, md: 6, lg: 7 }}>
          <RecentExpenses expensesPath={expensesPath} height={CHART_HEIGHT} />
        </Grid>
      </Grid>

      <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 2 }}>
        “Previous period” is the same number of days right before this one.
      </Typography>
    </>
  );
}
