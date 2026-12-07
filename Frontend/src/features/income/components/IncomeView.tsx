import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Divider from '@mui/material/Divider';
import Grid from '@mui/material/Grid';
import LinearProgress from '@mui/material/LinearProgress';
import MenuItem from '@mui/material/MenuItem';
import Skeleton from '@mui/material/Skeleton';
import Snackbar from '@mui/material/Snackbar';
import Stack from '@mui/material/Stack';
import TablePagination from '@mui/material/TablePagination';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import AddIcon from '@mui/icons-material/Add';
import CalendarMonthOutlined from '@mui/icons-material/CalendarMonthOutlined';
import EmojiEventsOutlined from '@mui/icons-material/EmojiEventsOutlined';
import SavingsOutlined from '@mui/icons-material/SavingsOutlined';
import TrendingUpOutlined from '@mui/icons-material/TrendingUpOutlined';
import type { AccountOption } from '@/shared/components/AccountSelect';
import { PageHeader } from '@/shared/components/PageHeader';
import { CUSTOM_PERIOD_ID, PERIOD_PRESETS, PeriodSelect } from '@/shared/components/PeriodSelect';
import { SummaryCard } from '@/shared/components/SummaryCard';
import type { DateRange } from '@/shared/types/common';
import { daysInclusive } from '@/shared/utils/dateRange';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import { getErrorMessage } from '@/shared/utils/getErrorMessage';
import { INCOME_SOURCES, SOURCE_IDS } from '../constants/sources';
import { useIncomeSummary } from '../hooks/useIncomeSummary';
import { useIncomes } from '../hooks/useIncomes';
import { incomeService } from '../services/incomeService';
import type { Income, IncomeInput, IncomeSource } from '../types/income.types';
import { nextMonthCopy } from '../utils/income';
import { DeleteIncomeDialog } from './DeleteIncomeDialog';
import { IncomeBySource } from './IncomeBySource';
import { IncomeFormDialog } from './IncomeFormDialog';
import { IncomeTable } from './IncomeTable';

type Notice = { severity: 'success' | 'error'; message: string } | null;
type Editing = { income?: Income; preset?: IncomeInput } | null;

const DEFAULT_PERIOD = 'last-12-months';
const DAYS_PER_MONTH = 365.25 / 12;
const filterSx = { minWidth: 180, flex: { xs: '1 1 100%', sm: '0 0 auto' } } as const;

const presetRange = (id: string) => PERIOD_PRESETS.find((p) => p.id === id)!.range(new Date());

interface IncomeViewProps {
  /** Accounts income can go into (given by the page: accounts are another feature). */
  accountOptions?: AccountOption[];
}

/** The Income screen: totals for a period, where it came from, and the list with add, "add again", edit, delete. */
export function IncomeView({ accountOptions }: IncomeViewProps) {
  const [period, setPeriod] = useState<{ id: string; range: DateRange }>(() => ({
    id: DEFAULT_PERIOD,
    range: presetRange(DEFAULT_PERIOD),
  }));
  const [source, setSource] = useState<IncomeSource | undefined>();
  const [page, setPage] = useState(0); // MUI is 0-based, the API is 1-based
  const [pageSize, setPageSize] = useState(20);
  const [reloadToken, setReloadToken] = useState(0);
  const [editing, setEditing] = useState<Editing>(null);
  const [toDelete, setToDelete] = useState<Income | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  const { range } = period;
  const filters = { ...range, source };
  const list = useIncomes(page + 1, pageSize, filters);
  const { data: summary } = useIncomeSummary(range, reloadToken);
  const reload = () => {
    list.refetch();
    setReloadToken((t) => t + 1);
  };

  // Back to the first page whenever the filters change.
  const filterKey = JSON.stringify(filters);
  const [pageFilterKey, setPageFilterKey] = useState(filterKey);
  if (pageFilterKey !== filterKey) {
    setPageFilterKey(filterKey);
    setPage(0);
  }

  const days = daysInclusive(range.from, range.to);
  const top = summary?.bySource[0];
  const change =
    summary && summary.previous.amount > 0
      ? ((summary.total.amount - summary.previous.amount) / summary.previous.amount) * 100
      : null;

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await incomeService.remove(toDelete.id);
      setNotice({ severity: 'success', message: `Deleted “${toDelete.title}”` });
      setToDelete(null);
      if (page > 0 && list.data?.items.length === 1) setPage(page - 1);
      reload();
    } catch (err) {
      setNotice({ severity: 'error', message: getErrorMessage(err) });
    } finally {
      setDeleting(false);
    }
  };

  const addButton = (
    <Button variant="contained" startIcon={<AddIcon />} onClick={() => setEditing({})}>
      Add income
    </Button>
  );
  const nothingYet = list.data?.total === 0 && summary?.total.count === 0 && summary.previous.count === 0 && !source;

  return (
    <>
      <PageHeader title="Income" subtitle="Salary, interest, refunds and other money coming in" actions={addButton} />

      <Grid container spacing={{ xs: 1.5, sm: 2.5 }} sx={{ mb: { xs: 1.5, sm: 2.5 } }}>
        <Grid size={{ xs: 6, md: 4 }}>
          <SummaryCard
            label="Income"
            icon={<TrendingUpOutlined />}
            value={summary ? formatCurrency(summary.total.amount) : <Skeleton width={120} />}
            footer={
              summary &&
              (change === null
                ? `${summary.total.count} ${summary.total.count === 1 ? 'entry' : 'entries'}`
                : `${change >= 0 ? '▲' : '▼'} ${Math.abs(Math.round(change))}% vs previous ${days} days`)
            }
          />
        </Grid>
        <Grid size={{ xs: 6, md: 4 }}>
          <SummaryCard
            label={days >= 28 ? 'Per month' : 'Entries'}
            icon={<CalendarMonthOutlined />}
            value={
              summary ? (
                days >= 28 ? (
                  formatCurrency(Math.round(summary.total.amount / (days / DAYS_PER_MONTH)))
                ) : (
                  summary.total.count
                )
              ) : (
                <Skeleton width={120} />
              )
            }
            footer={days >= 28 ? `On average, over ${Math.round(days / DAYS_PER_MONTH)} months` : `In ${days} days`}
          />
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <SummaryCard
            label="Biggest source"
            icon={<EmojiEventsOutlined />}
            value={summary ? top ? INCOME_SOURCES[top.source].label : '—' : <Skeleton width={120} />}
            footer={top && `${formatCurrency(top.amount)} · ${Math.round(top.share * 100)}% of income`}
          />
        </Grid>
      </Grid>

      <Grid container spacing={{ xs: 1.5, sm: 2.5 }}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Card>
            <Stack direction="row" sx={{ p: 2, alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
              <PeriodSelect
                periodId={period.id}
                range={range}
                onPresetChange={(id) => setPeriod({ id, range: presetRange(id) })}
                onCustomChange={(next) => setPeriod({ id: CUSTOM_PERIOD_ID, range: next })}
                sx={{ ...filterSx, minWidth: 220 }}
              />
              <TextField
                select
                size="small"
                label="Source"
                value={source ?? ''}
                onChange={(e) => setSource((e.target.value || undefined) as IncomeSource | undefined)}
                fullWidth={false}
                sx={filterSx}
                slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
              >
                <MenuItem value="">All sources</MenuItem>
                {SOURCE_IDS.map((id) => (
                  <MenuItem key={id} value={id}>
                    {INCOME_SOURCES[id].label}
                  </MenuItem>
                ))}
              </TextField>
              {list.data && (
                <Typography variant="body2" color="text.secondary">
                  {list.data.total} {list.data.total === 1 ? 'entry' : 'entries'}
                </Typography>
              )}
            </Stack>
            <Divider />
            <LinearProgress sx={{ visibility: list.loading ? 'visible' : 'hidden' }} />

            {list.error && (
              <Alert
                severity="error"
                sx={{ m: 2 }}
                action={
                  <Button color="inherit" size="small" onClick={list.refetch}>
                    Retry
                  </Button>
                }
              >
                {list.error}
              </Alert>
            )}

            {nothingYet ? (
              <Stack spacing={2} sx={{ alignItems: 'center', textAlign: 'center', py: 8, px: 2 }}>
                <SavingsOutlined sx={{ fontSize: 48, color: 'text.disabled' }} />
                <Box>
                  <Typography variant="h6">No income in this period</Typography>
                  <Typography variant="body2" color="text.secondary">
                    Add your salary and other income to see your cash flow and how much you save. Put it into an account
                    to keep its balance up to date.
                  </Typography>
                </Box>
                {addButton}
              </Stack>
            ) : (
              <>
                {list.data?.total === 0 ? (
                  <Stack spacing={1} sx={{ alignItems: 'center', py: 6 }}>
                    <Typography color="text.secondary">No income matches these filters.</Typography>
                    {source && (
                      <Button size="small" onClick={() => setSource(undefined)}>
                        All sources
                      </Button>
                    )}
                  </Stack>
                ) : (
                  <IncomeTable
                    incomes={list.data?.items ?? []}
                    onRepeat={(income) => setEditing({ preset: nextMonthCopy(income) })}
                    onEdit={(income) => setEditing({ income })}
                    onDelete={setToDelete}
                  />
                )}
                <TablePagination
                  component="div"
                  count={list.data?.total ?? 0}
                  page={page}
                  rowsPerPage={pageSize}
                  rowsPerPageOptions={[10, 20, 50]}
                  onPageChange={(_e, next) => setPage(next)}
                  onRowsPerPageChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setPage(0);
                  }}
                />
              </>
            )}
          </Card>
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <IncomeBySource summary={summary} selected={source} onSelect={setSource} />
        </Grid>
      </Grid>

      <IncomeFormDialog
        open={!!editing}
        income={editing?.income}
        preset={editing?.preset}
        accounts={accountOptions}
        onClose={() => setEditing(null)}
        onSaved={(income) => {
          const added = !editing?.income;
          setEditing(null);
          const outside = income.date < range.from || income.date > range.to;
          setNotice({
            severity: 'success',
            message: `${added ? 'Added' : 'Saved'} “${income.title}”${outside ? ', dated outside this period' : ''}`,
          });
          reload();
        }}
      />
      <DeleteIncomeDialog
        income={toDelete}
        deleting={deleting}
        onCancel={() => setToDelete(null)}
        onConfirm={confirmDelete}
      />
      <Snackbar
        open={!!notice}
        autoHideDuration={3000}
        onClose={() => setNotice(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        {notice ? (
          <Alert severity={notice.severity} variant="filled" onClose={() => setNotice(null)}>
            {notice.message}
          </Alert>
        ) : undefined}
      </Snackbar>
    </>
  );
}
