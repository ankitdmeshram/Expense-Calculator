import Chip from '@mui/material/Chip';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import { formatDate } from '@/shared/utils/formatDate';
import { categoryInfo } from '../constants/categories';
import type { Expense } from '../types/expense.types';

// Date and category get their own columns from "sm" up; on phones they sit under the title.
const wide = { display: { xs: 'none', sm: 'table-cell' } } as const;

export function ExpenseTable({ expenses }: { expenses: Expense[] }) {
  return (
    <TableContainer>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell sx={wide}>Date</TableCell>
            <TableCell>Expense</TableCell>
            <TableCell sx={wide}>Category</TableCell>
            <TableCell align="right">Amount</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {expenses.map((expense) => {
            const { label, icon: Icon } = categoryInfo(expense.category);
            return (
              <TableRow key={expense.id} hover>
                <TableCell sx={{ ...wide, whiteSpace: 'nowrap', color: 'text.secondary' }}>
                  {formatDate(expense.date)}
                </TableCell>
                <TableCell>
                  <Typography variant="body2" sx={{ fontWeight: 500 }}>
                    {expense.title}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ display: { sm: 'none' } }}>
                    {formatDate(expense.date)} · {label}
                  </Typography>
                  {expense.note && (
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }} noWrap>
                      {expense.note}
                    </Typography>
                  )}
                </TableCell>
                <TableCell sx={wide}>
                  <Chip icon={<Icon />} label={label} size="small" variant="outlined" />
                </TableCell>
                <TableCell align="right" sx={{ whiteSpace: 'nowrap', fontWeight: 500 }}>
                  {formatCurrency(expense.amount)}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
