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
import { useCategories } from '@/features/categories';
import { PageHeader } from '@/shared/components/PageHeader';
import { getErrorMessage } from '@/shared/utils/getErrorMessage';
import { useExpenses } from '../hooks/useExpenses';
import { expenseService } from '../services/expenseService';
import type { Expense } from '../types/expense.types';
import { DeleteExpenseDialog } from './DeleteExpenseDialog';
import { ExpenseFormDialog } from './ExpenseFormDialog';
import { ExpenseTable } from './ExpenseTable';

type Notice = { severity: 'success' | 'error'; message: string } | null;

/** The Expenses screen: add button, category filter, paged list with edit and delete. */
export function ExpensesView() {
  const [page, setPage] = useState(0); // MUI is 0-based, the API is 1-based
  const [pageSize, setPageSize] = useState(20);
  const [categoryId, setCategoryId] = useState(''); // '' = all categories
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [toDelete, setToDelete] = useState<Expense | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const { data, error, loading, refetch } = useExpenses(page + 1, pageSize, categoryId);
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

  const isEmpty = data?.total === 0 && !categoryId;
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
            value={categories.some((c) => c.id === categoryId) ? categoryId : ''}
            onChange={(e) => {
              setCategoryId(e.target.value);
              setPage(0);
            }}
            fullWidth={false}
            sx={{ minWidth: 180 }}
            slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
          >
            <MenuItem value="">All categories</MenuItem>
            {categories.map(({ id, name }) => (
              <MenuItem key={id} value={id}>
                {name}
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
        onCategoryCreated={refetchCategories}
        onClose={() => setAdding(false)}
        onSaved={(expense) => {
          setAdding(false);
          setNotice({ severity: 'success', message: `Added “${expense.title}”` });
          // Show it: back to the first page of all categories (newest first).
          if (page !== 0 || categoryId) {
            setPage(0);
            setCategoryId('');
          } else {
            refetch();
          }
        }}
      />
      <ExpenseFormDialog
        open={!!editing}
        expense={editing}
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
