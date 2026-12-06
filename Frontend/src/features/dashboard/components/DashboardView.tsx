import { useState } from 'react';
import { Link as RouterLink, useNavigate, useSearchParams } from 'react-router';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Grid from '@mui/material/Grid';
import LinearProgress from '@mui/material/LinearProgress';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import Typography from '@mui/material/Typography';
import AccountBalanceWalletOutlined from '@mui/icons-material/AccountBalanceWalletOutlined';
import CalendarTodayOutlined from '@mui/icons-material/CalendarTodayOutlined';
import EmojiEventsOutlined from '@mui/icons-material/EmojiEventsOutlined';
import ReceiptLongOutlined from '@mui/icons-material/ReceiptLongOutlined';
import { expenseFiltersSearch, type ExpenseFilters } from '@/features/expenses';
import { PageHeader } from '@/shared/components/PageHeader';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import { formatDate } from '@/shared/utils/formatDate';
import { CUSTOM_PERIOD_ID, resolvePeriod } from '../constants/periods';
import { useSpendingSummary } from '../hooks/useSpendingSummary';
import { daysInclusive } from '../utils/dateRange';
import { formatPercent } from '../utils/labels';
import { CategoryBreakdownChart } from './CategoryBreakdownChart';
import { CategoryTable } from './CategoryTable';
import { ChangeChip } from './ChangeChip';
import { ChartCard } from './ChartCard';
import { RecentExpenses } from './RecentExpenses';
import { SpendingOverTimeChart } from './SpendingOverTimeChart';
import { PeriodSelect } from './PeriodSelect';
import { StatCard } from './StatCard';
import { WeekdayChart } from './WeekdayChart';

/** Chart body heights: shorter on phones so a chart fits on screen with its title. */
const CHART_HEIGHT = { desktop: 280, phone: 220 };
const DONUT_HEIGHT = { desktop: 220, phone: 180 };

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
  const isPhone = useMediaQuery(useTheme().breakpoints.down('sm'));
  const chartHeight = isPhone ? CHART_HEIGHT.phone : CHART_HEIGHT.desktop;
  const donutHeight = isPhone ? DONUT_HEIGHT.phone : DONUT_HEIGHT.desktop;
  const first = !summary; // first load: skeletons instead of charts
  const nothingInPeriod = summary?.total.count === 0;
  const topCategory = summary?.byCategory[0];

  // Everything on the dashboard opens the expenses behind it: the period, a bar's day/month, a category.
  const navigate = useNavigate();
  const expensesLink = (filters: ExpenseFilters = {}) => expensesPath + expenseFiltersSearch({ ...range, ...filters });
  const categoryLink = (categoryId: string) => expensesLink({ categoryId });
  const seeExpenses = 'See these expenses';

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
      <LinearProgress sx={{ height: 3, mb: { xs: 1.5, sm: 2 }, visibility: loading && !first ? 'visible' : 'hidden' }} />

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
          {isPhone ? 'No expenses in this period.' : 'No expenses in this period. Pick another period above, or add one.'}
        </Alert>
      )}

      {/* Phones: Total spent gets its own row, Expenses + Daily average share one, Top category its own. */}
      <Grid container spacing={{ xs: 1.5, sm: 2.5 }}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatCard
            hero
            to={expensesLink()}
            linkLabel={seeExpenses}
            label="Total spent"
            icon={<AccountBalanceWalletOutlined />}
            value={summary ? formatCurrency(summary.total.amount) : null}
            footer={summary && <ChangeChip current={summary.total.amount} previous={summary.previous.amount} />}
          />
        </Grid>
        <Grid size={{ xs: 6, lg: 3 }}>
          <StatCard
            halfOnPhone
            to={expensesLink()}
            linkLabel={seeExpenses}
            label="Expenses"
            icon={<ReceiptLongOutlined />}
            value={summary ? summary.total.count.toLocaleString() : null}
            footer={
              summary &&
              (isPhone
                ? `Previous: ${summary.previous.count.toLocaleString()}`
                : `${summary.previous.count.toLocaleString()} in the previous ${daysInclusive(summary.from, summary.to)} days`)
            }
          />
        </Grid>
        <Grid size={{ xs: 6, lg: 3 }}>
          <StatCard
            halfOnPhone
            to={expensesLink()}
            linkLabel={seeExpenses}
            label="Daily average"
            icon={<CalendarTodayOutlined />}
            value={summary ? formatCurrency(summary.total.dailyAverage) : null}
            footer={isPhone ? 'Per day' : 'Total ÷ days in the period'}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatCard
            to={topCategory ? categoryLink(topCategory.category.id) : expensesLink()}
            linkLabel={seeExpenses}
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
            subtitle={summary ? `Per ${summary.granularity} · tap a bar for its expenses` : undefined}
            height={chartHeight}
            loading={first}
          >
            {summary && (
              <SpendingOverTimeChart
                summary={summary}
                height={chartHeight}
                onSelectRange={(bucket) => void navigate(expensesLink(bucket))}
              />
            )}
          </ChartCard>
        </Grid>
        <Grid size={{ xs: 12, lg: 5 }}>
          <ChartCard
            title="By category"
            height={chartHeight}
            loading={first}
            emptyText={nothingInPeriod ? 'Nothing to show for this period' : null}
          >
            {summary && <CategoryBreakdownChart summary={summary} height={donutHeight} categoryLink={categoryLink} />}
          </ChartCard>
        </Grid>

        <Grid size={12}>
          <ChartCard
            title="Category-wise expenses"
            subtitle={
              summary
                ? `${summary.byCategory.length} ${summary.byCategory.length === 1 ? 'category' : 'categories'} · tap one for its expenses`
                : undefined
            }
            height={160}
            loading={first}
            emptyText={nothingInPeriod ? 'Nothing to show for this period' : null}
          >
            {summary && <CategoryTable summary={summary} categoryLink={categoryLink} />}
          </ChartCard>
        </Grid>

        <Grid size={{ xs: 12, md: 6, lg: 5 }}>
          <ChartCard
            title="By day of the week"
            subtitle="Which days you spend the most"
            height={chartHeight}
            loading={first}
            emptyText={nothingInPeriod ? 'Nothing to show for this period' : null}
          >
            {summary && <WeekdayChart summary={summary} height={chartHeight} />}
          </ChartCard>
        </Grid>
        <Grid size={{ xs: 12, md: 6, lg: 7 }}>
          <RecentExpenses expensesPath={expensesPath} height={chartHeight} onChanged={refetch} />
        </Grid>
      </Grid>

      <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 2 }}>
        “Previous period” is the same number of days right before this one.
      </Typography>
    </>
  );
}
