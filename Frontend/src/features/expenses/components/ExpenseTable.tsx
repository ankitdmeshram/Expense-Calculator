import IconButton from '@mui/material/IconButton';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import DeleteOutlined from '@mui/icons-material/DeleteOutlined';
import EditOutlined from '@mui/icons-material/EditOutlined';
import { CategoryChip } from '@/features/categories';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import { formatDate } from '@/shared/utils/formatDate';
import type { Expense } from '../types/expense.types';

// Date and category get their own columns from "sm" up; on phones they sit under the title.
const wide = { display: { xs: 'none', sm: 'table-cell' } } as const;

interface ExpenseTableProps {
  expenses: Expense[];
  onEdit: (expense: Expense) => void;
  onDelete: (expense: Expense) => void;
}

export function ExpenseTable({ expenses, onEdit, onDelete }: ExpenseTableProps) {
  return (
    <TableContainer>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell sx={wide}>Date</TableCell>
            <TableCell>Expense</TableCell>
            <TableCell sx={wide}>Category</TableCell>
            <TableCell align="right">Amount</TableCell>
            <TableCell align="right" padding="checkbox" aria-label="Actions" />
          </TableRow>
        </TableHead>
        <TableBody>
          {expenses.map((expense) => (
            <TableRow key={expense.id} hover>
              <TableCell sx={{ ...wide, whiteSpace: 'nowrap', color: 'text.secondary' }}>
                {formatDate(expense.date)}
              </TableCell>
              <TableCell>
                <Typography variant="body2" sx={{ fontWeight: 500 }}>
                  {expense.title}
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: { sm: 'none' } }}>
                  {formatDate(expense.date)} · {expense.category.name}
                </Typography>
                {expense.note && (
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }} noWrap>
                    {expense.note}
                  </Typography>
                )}
              </TableCell>
              <TableCell sx={wide}>
                <CategoryChip category={expense.category} />
              </TableCell>
              <TableCell align="right" sx={{ whiteSpace: 'nowrap', fontWeight: 500 }}>
                {formatCurrency(expense.amount)}
                {expense.account && (
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    component="div"
                    noWrap
                    title={`Paid from ${expense.account.name}`}
                    sx={{ maxWidth: 140, ml: 'auto', fontWeight: 400 }}
                  >
                    {expense.account.name}
                  </Typography>
                )}
              </TableCell>
              <TableCell align="right" padding="none" sx={{ whiteSpace: 'nowrap', pr: 1 }}>
                <Tooltip title="Edit">
                  <IconButton size="small" aria-label={`Edit ${expense.title}`} onClick={() => onEdit(expense)}>
                    <EditOutlined fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Delete">
                  <IconButton
                    size="small"
                    color="error"
                    aria-label={`Delete ${expense.title}`}
                    onClick={() => onDelete(expense)}
                  >
                    <DeleteOutlined fontSize="small" />
                  </IconButton>
                </Tooltip>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
