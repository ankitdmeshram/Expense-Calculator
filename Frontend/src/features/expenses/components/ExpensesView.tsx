import { useState } from 'react';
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
import { PageHeader } from '@/shared/components/PageHeader';
import { EXPENSE_CATEGORIES } from '../constants/categories';
import { useExpenses } from '../hooks/useExpenses';
import type { ExpenseCategory } from '../types/expense.types';
import { AddExpenseDialog } from './AddExpenseDialog';
import { ExpenseTable } from './ExpenseTable';

/** The Expenses screen: add button, category filter, paged list. */
export function ExpensesView() {
  const [page, setPage] = useState(0); // MUI is 0-based, the API is 1-based
  const [pageSize, setPageSize] = useState(20);
  const [category, setCategory] = useState<ExpenseCategory | ''>('');
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const { data, error, loading, refetch } = useExpenses(page + 1, pageSize, category);

  const isEmpty = data?.total === 0 && !category;
  const addButton = (
    <Button variant="contained" startIcon={<AddIcon />} onClick={() => setAdding(true)}>
      Add expense
    </Button>
  );

  return (
    <>
      <PageHeader title="Expenses" subtitle="Add and manage your expenses" actions={addButton} />

      <Card>
        <Stack direction="row" spacing={2} sx={{ p: 2, alignItems: 'center' }}>
          <TextField
            select
            label="Category"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value as ExpenseCategory | '');
              setPage(0);
            }}
            fullWidth={false}
            sx={{ minWidth: 180 }}
            slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
          >
            <MenuItem value="">All categories</MenuItem>
            {EXPENSE_CATEGORIES.map(({ value, label }) => (
              <MenuItem key={value} value={value}>
                {label}
              </MenuItem>
            ))}
          </TextField>
          {data && (
            <Typography variant="body2" color="text.secondary">
              {data.total} {data.total === 1 ? 'expense' : 'expenses'}
            </Typography>
          )}
        </Stack>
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
              <Typography color="text.secondary" sx={{ textAlign: 'center', py: 6 }}>
                No expenses in this category.
              </Typography>
            ) : (
              <ExpenseTable expenses={data?.items ?? []} />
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

      <AddExpenseDialog
        open={adding}
        onClose={() => setAdding(false)}
        onCreated={(expense) => {
          setAdding(false);
          setNotice(`Added “${expense.title}”`);
          // Show it: back to the first page of all categories (newest first).
          if (page !== 0 || category) {
            setPage(0);
            setCategory('');
          } else {
            refetch();
          }
        }}
      />
      <Snackbar
        open={!!notice}
        autoHideDuration={3000}
        onClose={() => setNotice(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        {notice ? (
          <Alert severity="success" variant="filled" onClose={() => setNotice(null)}>
            {notice}
          </Alert>
        ) : undefined}
      </Snackbar>
    </>
  );
}
