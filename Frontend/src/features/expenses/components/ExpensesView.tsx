import { useState } from 'react';
import { useSearchParams } from 'react-router';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Divider from '@mui/material/Divider';
import LinearProgress from '@mui/material/LinearProgress';
import MenuItem from '@mui/material/MenuItem';
import Snackbar from '@mui/material/Snackbar';
import Stack from '@mui/material/Stack';
import TablePagination from '@mui/material/TablePagination';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import AddIcon from '@mui/icons-material/Add';
import ReceiptLongOutlined from '@mui/icons-material/ReceiptLongOutlined';
import { useCategories } from '@/features/categories';
import { PageHeader } from '@/shared/components/PageHeader';
import {
  ALL_PERIOD_ID,
  CUSTOM_PERIOD_ID,
  PERIOD_PRESETS,
  PeriodSelect,
  periodIdOf,
} from '@/shared/components/PeriodSelect';
import { getErrorMessage } from '@/shared/utils/getErrorMessage';
import { useExpenses } from '../hooks/useExpenses';
import { expenseService } from '../services/expenseService';
import type { Expense, ExpenseFilters } from '../types/expense.types';
import { expenseFiltersSearch, readExpenseFilters, readPeriodHint } from '../utils/expenseFilters';
import { ConditionsBar } from '../conditions/ConditionsBar';
import { FilterButton } from '../conditions/FilterButton';
import { NO_CONDITIONS, type ConditionSet } from '../conditions/conditions';
import { DeleteExpenseDialog } from './DeleteExpenseDialog';
import type { AccountOption } from '../types/expense.types';
import { ExpenseFormDialog } from './ExpenseFormDialog';
import { ExpenseTable } from './ExpenseTable';

type Notice = { severity: 'success' | 'error'; message: string } | null;

/** Filters share a row from "sm" up; on phones each takes the full width. */
const filterSx = { minWidth: 180, flex: { xs: '1 1 100%', sm: '0 0 auto' } } as const;

/** The Expenses screen: add button, filters (category, dates), paged list with edit and delete. */
interface ExpensesViewProps {
  /** Accounts an expense can be paid from (given by the page: accounts are another feature). */
  accountOptions?: AccountOption[];
}

export function ExpensesView({ accountOptions }: ExpensesViewProps) {
  // Filters live in the URL (?category=…&from=…&to=…) so the dashboard can link to a filtered list.
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = readExpenseFilters(searchParams);
  const { categoryId = '' } = filters;
  const hasFilters = !!(filters.categoryId || filters.from || filters.to || filters.conditions);
  const setFilters = (next: ExpenseFilters, periodHint?: string) =>
    setSearchParams(expenseFiltersSearch(next, periodHint), { replace: true });

  // The URL holds plain dates; the period picker names them when they match a preset today
  // (a dashboard link for 1–7 Dec reads "This month"), otherwise shows them as a custom range.
  const [today] = useState(() => new Date());
  const range = filters.from && filters.to ? { from: filters.from, to: filters.to } : undefined;
  // The picked preset rides along in the URL so "This week" keeps its name on a Monday, when it equals "Today".
  const periodId = range ? periodIdOf(range, today, readPeriodHint(searchParams)) : ALL_PERIOD_ID;
  const presetHint = periodId === ALL_PERIOD_ID || periodId === CUSTOM_PERIOD_ID ? undefined : periodId;
  const setConditions = (next: ConditionSet) =>
    setFilters({ ...filters, conditions: next.conditions.length ? next : undefined }, presetHint);
  const notDates: ExpenseFilters = { categoryId: filters.categoryId, conditions: filters.conditions }; // all but dates
  const choosePreset = (id: string) => {
    const preset = PERIOD_PRESETS.find((p) => p.id === id);
    setFilters({ ...notDates, ...preset?.range(today) }, preset?.id); // ALL_PERIOD_ID: no dates
  };

  const [page, setPage] = useState(0); // MUI is 0-based, the API is 1-based
  const [pageSize, setPageSize] = useState(20);
  // Back to the first page whenever the filters change (including through the URL).
  const filterKey = expenseFiltersSearch(filters);
  const [pageFilterKey, setPageFilterKey] = useState(filterKey);
  if (pageFilterKey !== filterKey) {
    setPageFilterKey(filterKey);
    setPage(0);
  }
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [toDelete, setToDelete] = useState<Expense | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const { data, error, loading, refetch } = useExpenses(page + 1, pageSize, filters);
  const { data: categories = [], refetch: refetchCategories } = useCategories();

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await expenseService.remove(toDelete.id);
      setNotice({ severity: 'success', message: `Deleted “${toDelete.title}”` });
      setToDelete(null);
      // If that was the only row on a later page, step back a page; otherwise just reload.
      if (page > 0 && data?.items.length === 1) setPage(page - 1);
      else refetch();
    } catch (err) {
      setNotice({ severity: 'error', message: getErrorMessage(err) });
    } finally {
      setDeleting(false);
    }
  };

  const isEmpty = data?.total === 0 && !hasFilters;

  const addButton = (
    <Button variant="contained" startIcon={<AddIcon />} onClick={() => setAdding(true)}>
      Add expense
    </Button>
  );

  return (
    <>
      <PageHeader title="Expenses" subtitle="Add and manage your expenses" actions={addButton} />

      <Card>
        <Stack direction="row" sx={{ p: 2, alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
          <TextField
            select
            label="Category"
            value={categories.some((c) => c.id === categoryId) ? categoryId : ''}
            onChange={(e) => setFilters({ ...filters, categoryId: e.target.value || undefined }, presetHint)}
            fullWidth={false}
            sx={filterSx}
            slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
          >
            <MenuItem value="">All categories</MenuItem>
            {categories.map(({ id, name }) => (
              <MenuItem key={id} value={id}>
                {name}
              </MenuItem>
            ))}
          </TextField>
          <PeriodSelect
            periodId={periodId}
            range={range}
            allLabel="All dates"
            onPresetChange={choosePreset}
            onCustomChange={(next) => setFilters({ ...notDates, ...next })}
            sx={{ ...filterSx, minWidth: 240 }}
          />
          <FilterButton
            value={filters.conditions ?? NO_CONDITIONS}
            categories={categories}
            onChange={setConditions}
          />
          {data && (
            <Typography variant="body2" color="text.secondary">
              {data.total} {data.total === 1 ? 'expense' : 'expenses'}
            </Typography>
          )}
        </Stack>
        {filters.conditions && (
          <Box sx={{ px: 2, pb: 2, mt: -0.5 }}>
            <ConditionsBar value={filters.conditions} categories={categories} onChange={setConditions} />
          </Box>
        )}
        <Divider />
        <LinearProgress sx={{ visibility: loading ? 'visible' : 'hidden' }} />

        {error && (
          <Alert
            severity="error"
            sx={{ m: 2 }}
            action={
              <Button color="inherit" size="small" onClick={refetch}>
                Retry
              </Button>
            }
          >
            {error}
          </Alert>
        )}

        {isEmpty ? (
          <Stack spacing={2} sx={{ alignItems: 'center', textAlign: 'center', py: 8, px: 2 }}>
            <ReceiptLongOutlined sx={{ fontSize: 48, color: 'text.disabled' }} />
            <Box>
              <Typography variant="h6">No expenses yet</Typography>
              <Typography variant="body2" color="text.secondary">
                Add your first expense to start tracking where your money goes.
              </Typography>
            </Box>
            {addButton}
          </Stack>
        ) : (
          <>
            {data?.total === 0 ? (
              <Stack spacing={1} sx={{ alignItems: 'center', py: 6 }}>
                <Typography color="text.secondary">No expenses match these filters.</Typography>
                <Button size="small" onClick={() => setFilters({})}>
                  Clear filters
                </Button>
              </Stack>
            ) : (
              <ExpenseTable expenses={data?.items ?? []} onEdit={setEditing} onDelete={setToDelete} />
            )}
            <TablePagination
              component="div"
              count={data?.total ?? 0}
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

      <ExpenseFormDialog
        open={adding}
        categories={categories}
        accounts={accountOptions}
        onCategoryCreated={refetchCategories}
        onClose={() => setAdding(false)}
        onSaved={(expense) => {
          setAdding(false);
          setNotice({ severity: 'success', message: `Added “${expense.title}”` });
          // Show it: back to the first page with no filters (newest first).
          if (hasFilters) {
            setFilters({});
          } else if (page !== 0) {
            setPage(0);
          } else {
            refetch();
          }
        }}
      />
      <ExpenseFormDialog
        open={!!editing}
        expense={editing}
        accounts={accountOptions}
        categories={categories}
        onCategoryCreated={refetchCategories}
        onClose={() => setEditing(null)}
        onSaved={(expense) => {
          setEditing(null);
          setNotice({ severity: 'success', message: `Saved “${expense.title}”` });
          refetch();
        }}
      />
      <DeleteExpenseDialog
        expense={toDelete}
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
