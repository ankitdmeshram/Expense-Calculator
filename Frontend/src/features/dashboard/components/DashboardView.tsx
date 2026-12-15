import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Grid from '@mui/material/Grid';
import LinearProgress from '@mui/material/LinearProgress';
import Snackbar from '@mui/material/Snackbar';
import Stack from '@mui/material/Stack';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import Typography from '@mui/material/Typography';
import AddIcon from '@mui/icons-material/Add';
import AccountBalanceWalletOutlined from '@mui/icons-material/AccountBalanceWalletOutlined';
import CalendarTodayOutlined from '@mui/icons-material/CalendarTodayOutlined';
import EmojiEventsOutlined from '@mui/icons-material/EmojiEventsOutlined';
import ReceiptLongOutlined from '@mui/icons-material/ReceiptLongOutlined';
import { NetWorthCard, useAccountOptions } from '@/features/accounts';
import { useCategories } from '@/features/categories';
import { CashFlowCard } from '@/features/income';
import {
  ConditionsBar,
  ExpenseFormDialog,
  FilterButton,
  expenseFiltersSearch,
  readConditionSet,
  writeConditionSet,
  type ConditionSet,
  type ExpenseFilters,
} from '@/features/expenses';
import { PageHeader } from '@/shared/components/PageHeader';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import { formatDate } from '@/shared/utils/formatDate';
import { CUSTOM_PERIOD_ID, PeriodSelect } from '@/shared/components/PeriodSelect';
import { daysInclusive } from '@/shared/utils/dateRange';
import { resolvePeriod } from '../constants/periods';
import { UpcomingPaymentsCard } from './UpcomingPaymentsCard';
import { useSpendingSummary } from '../hooks/useSpendingSummary';
import { formatPercent } from '../utils/labels';
import { CategoryBreakdownChart } from './CategoryBreakdownChart';
import { CategoryTable } from './CategoryTable';
import { ChangeChip } from './ChangeChip';
import { ChartCard } from './ChartCard';
import { RecentExpenses } from './RecentExpenses';
import { SpendingOverTimeChart } from './SpendingOverTimeChart';
import { StatCard } from './StatCard';
import { WeekdayChart } from './WeekdayChart';

/** Chart body heights: shorter on phones so a chart fits on screen with its title. */
const CHART_HEIGHT = { desktop: 280, phone: 220 };
const DONUT_HEIGHT = { desktop: 220, phone: 180 };

interface DashboardViewProps {
  /** Where "View all" / "Add expense" go (routes belong to the app, not this feature). */
  expensesPath: string;
  subscriptionsPath: string;
  billsPath: string;
  loansPath: string;
  /** The Accounts page, for the net worth card. */
  accountsPath: string;
  /** The Income page, for the cash flow card. */
  incomePath: string;
}

/** Spending overview for a chosen period: headline numbers, charts and the latest expenses. */
export function DashboardView({
  expensesPath,
  incomePath,
  subscriptionsPath,
  billsPath,
  loansPath,
  accountsPath,
}: DashboardViewProps) {
  const accountOptions = useAccountOptions();
  // The period lives in the URL (?period=last-month, or ?period=custom&from=…&to=…),
  // so it survives reloads and can be shared.
  const [searchParams, setSearchParams] = useSearchParams();
  const [today] = useState(() => new Date());
  const period = resolvePeriod(searchParams, today);
  const { range } = period;
  // The global filter (?where=amount.gt.500&match=any): applies to every number, chart and list here.
  const conditions = readConditionSet(searchParams);
  const filtered = conditions.conditions.length > 0;
  /** Replaces the period params, keeping the filter. */
  const setPeriodParams = (next: Record<string, string>) =>
    setSearchParams(writeConditionSet(new URLSearchParams(next), conditions), { replace: true });
  const setConditions = (next: ConditionSet) =>
    setSearchParams(writeConditionSet(new URLSearchParams(searchParams), next), { replace: true });

  const { data: summary, error, loading, refetch } = useSpendingSummary(range, conditions);
  const isPhone = useMediaQuery(useTheme().breakpoints.down('sm'));
  const chartHeight = isPhone ? CHART_HEIGHT.phone : CHART_HEIGHT.desktop;
  const donutHeight = isPhone ? DONUT_HEIGHT.phone : DONUT_HEIGHT.desktop;
  const first = !summary; // first load: skeletons instead of charts
  const nothingInPeriod = summary?.total.count === 0;
  const topCategory = summary?.byCategory[0];

  // Everything on the dashboard opens the expenses behind it: the period, a bar's day/month, a category.
  const navigate = useNavigate();
  const expensesLink = (filters: ExpenseFilters = {}) =>
    expensesPath + expenseFiltersSearch({ ...range, ...(filtered && { conditions }), ...filters });
  const categoryLink = (categoryId: string) => expensesLink({ categoryId });
  const seeExpenses = 'See these expenses';

  // Adding an expense right here; afterwards the numbers, charts and recent list reload.
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState<string | null>(null); // snackbar text
  const [reloadToken, setReloadToken] = useState(0);
  const { data: categories = [], refetch: refetchCategories } = useCategories();
  const reload = () => {
    refetch();
    setReloadToken((t) => t + 1);
  };

  const headerActions = (
    <Stack direction="row" spacing={1.5}>
      <PeriodSelect
        periodId={period.id}
        range={range}
        onPresetChange={(id) => setPeriodParams({ period: id })}
        onCustomChange={({ from, to }) => setPeriodParams({ period: CUSTOM_PERIOD_ID, from, to })}
        sx={{ minWidth: { sm: 200 }, flex: { xs: 1, sm: 'none' } }}
      />
      <FilterButton value={conditions} onChange={setConditions} categories={categories} compactOnPhone />
      <Button variant="contained" startIcon={<AddIcon />} onClick={() => setAdding(true)} sx={{ flexShrink: 0 }}>
        Add expense
      </Button>
    </Stack>
  );

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle={`${formatDate(range.from)} – ${formatDate(range.to)} · ${daysInclusive(range.from, range.to)} days`}
        actions={headerActions}
      />
      {filtered && (
        // Active filters, right under the header (added with the Filter button up there).
        <Box sx={{ mt: { xs: -0.5, sm: -1 }, mb: 1.5 }}>
          <ConditionsBar value={conditions} onChange={setConditions} categories={categories} />
        </Box>
      )}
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
            filtered ? (
              <Button color="inherit" size="small" onClick={() => setConditions({ conditions: [], match: 'all' })}>
                Clear filter
              </Button>
            ) : (
              <Button color="inherit" size="small" onClick={() => setAdding(true)}>
                Add expense
              </Button>
            )
          }
        >
          {filtered
            ? 'No expenses in this period match the filter.'
            : isPhone
              ? 'No expenses in this period.'
              : 'No expenses in this period. Pick another period above, or add one.'}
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

        {/* Even split on desktop so "By category" has room for its list beside the donut; 7/5 once the screen is wide. */}
        <Grid size={{ xs: 12, lg: 6, xl: 7 }}>
          <ChartCard
            title="Spending over time"
            subtitle={summary ? `Per ${summary.granularity} · tap a bar for its expenses` : undefined}
            height={chartHeight}
            loading={first}
            fill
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
        <Grid size={{ xs: 12, lg: 6, xl: 5 }}>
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

        {/* Two by two: money in vs out and net worth, then what's due and the latest expenses; weekdays below. */}
        <Grid size={{ xs: 12, md: 6 }}>
          <CashFlowCard
            range={range}
            spent={summary ? summary.total.amount : null}
            filtered={filtered}
            incomePath={incomePath}
            reloadToken={reloadToken}
          />
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <NetWorthCard accountsPath={accountsPath} />
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          {/* Paying a bill or an EMI adds an expense, so everything here reloads. */}
          <UpcomingPaymentsCard
            subscriptionsPath={subscriptionsPath}
            billsPath={billsPath}
            loansPath={loansPath}
            onChanged={reload}
            accountOptions={accountOptions}
          />
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <RecentExpenses
            expensesPath={expensesPath}
            height={chartHeight}
            reloadToken={reloadToken}
            conditions={conditions}
            onChanged={refetch}
            accountOptions={accountOptions}
          />
        </Grid>
        <Grid size={12}>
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
      </Grid>

      <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 2 }}>
        “Previous period” is the same number of days right before this one.
      </Typography>

      <ExpenseFormDialog
        open={adding}
        categories={categories}
        accounts={accountOptions}
        onCategoryCreated={refetchCategories}
        onClose={() => setAdding(false)}
        onSaved={(expense) => {
          setAdding(false);
          const outside = expense.date < range.from || expense.date > range.to;
          setAdded(
            outside
              ? `Added “${expense.title}” — dated ${formatDate(expense.date)}, outside this period`
              : `Added “${expense.title}”`,
          );
          reload();
        }}
      />
      <Snackbar
        open={!!added}
        autoHideDuration={4000}
        onClose={() => setAdded(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        {added ? (
          <Alert severity="success" variant="filled" onClose={() => setAdded(null)}>
            {added}
          </Alert>
        ) : undefined}
      </Snackbar>
    </>
  );
}
