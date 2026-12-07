import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import { formatDate } from '@/shared/utils/formatDate';
import { INCOME_SOURCES } from '../constants/sources';
import type { Income } from '../types/income.types';
import { plus } from '../utils/income';
import { IncomeRowActions } from './IncomeRowActions';
import { IncomeSourceAvatar } from './IncomeSourceAvatar';

// The date gets its own column from "sm" up; on phones it sits under the title.
const wide = { display: { xs: 'none', sm: 'table-cell' } } as const;

interface IncomeTableProps {
  incomes: Income[];
  onRepeat: (income: Income) => void;
  onEdit: (income: Income) => void;
  onDelete: (income: Income) => void;
}

/** Income, newest first: date, what it was (source, note), amount and the account it went into. */
export function IncomeTable({ incomes, onRepeat, onEdit, onDelete }: IncomeTableProps) {
  return (
    <TableContainer>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell sx={wide}>Date</TableCell>
            <TableCell>Income</TableCell>
            <TableCell align="right">Amount</TableCell>
            <TableCell align="right" padding="checkbox" aria-label="Actions" />
          </TableRow>
        </TableHead>
        <TableBody>
          {incomes.map((income) => (
            <TableRow key={income.id} hover>
              <TableCell sx={{ ...wide, whiteSpace: 'nowrap', color: 'text.secondary', width: 120 }}>
                {formatDate(income.date)}
              </TableCell>
              <TableCell sx={{ maxWidth: 0, width: '100%' }}>
                <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', minWidth: 0 }}>
                  <IncomeSourceAvatar source={income.source} size={32} />
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="body2" sx={{ fontWeight: 500 }} noWrap>
                      {income.title}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" component="div" noWrap>
                      <Box component="span" sx={{ display: { sm: 'none' } }}>
                        {formatDate(income.date)} ·{' '}
                      </Box>
                      {INCOME_SOURCES[income.source].label}
                      {income.note && ` · ${income.note}`}
                    </Typography>
                  </Box>
                </Stack>
              </TableCell>
              <TableCell align="right" sx={{ whiteSpace: 'nowrap', fontWeight: 600, color: 'success.main' }}>
                {plus(formatCurrency(income.amount))}
                {income.account && (
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    component="div"
                    noWrap
                    title={`Received in ${income.account.name}`}
                    sx={{ maxWidth: 140, ml: 'auto', fontWeight: 400 }}
                  >
                    {income.account.name}
                  </Typography>
                )}
              </TableCell>
              <TableCell align="right" padding="none" sx={{ whiteSpace: 'nowrap', pr: { xs: 0.5, sm: 1 } }}>
                <IncomeRowActions
                  title={income.title}
                  onRepeat={() => onRepeat(income)}
                  onEdit={() => onEdit(income)}
                  onDelete={() => onDelete(income)}
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
