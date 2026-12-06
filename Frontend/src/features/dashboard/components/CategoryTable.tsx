import { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router';
import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableFooter from '@mui/material/TableFooter';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TableSortLabel from '@mui/material/TableSortLabel';
import Typography from '@mui/material/Typography';
import { CategoryAvatar } from '@/features/categories';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import type { SpendingSummary } from '../types/summary.types';
import { formatShare, percentChange } from '../utils/labels';
import { ChangeChip } from './ChangeChip';

type Row = SpendingSummary['byCategory'][number];
type SortKey = 'name' | 'count' | 'amount' | 'change';

/** How each column sorts. A category that is new this period counts as the largest increase. */
const SORTERS: Record<SortKey, (a: Row, b: Row) => number> = {
  name: (a, b) => a.category.name.localeCompare(b.category.name),
  count: (a, b) => a.count - b.count,
  amount: (a, b) => a.amount - b.amount,
  change: (a, b) =>
    (percentChange(a.amount, a.previousAmount) ?? Infinity) - (percentChange(b.amount, b.previousAmount) ?? Infinity),
};
/** Text reads best A→Z; numbers biggest first. */
const FIRST_DIRECTION: Record<SortKey, 'asc' | 'desc'> = { name: 'asc', count: 'desc', amount: 'desc', change: 'desc' };

// From "sm" up these get their own columns; on phones they move under the category name.
const wide = { display: { xs: 'none', sm: 'table-cell' } } as const;
const phoneOnly = { display: { xs: 'flex', sm: 'none' } } as const;

interface CategoryTableProps {
  summary: SpendingSummary;
  /** That category's expenses in this period. */
  categoryLink: (categoryId: string) => string;
}

/** Every category with spending in the period: amount, number of expenses, share and change. Sortable. */
export function CategoryTable({ summary, categoryLink }: CategoryTableProps) {
  const navigate = useNavigate();
  const [sort, setSort] = useState<{ key: SortKey; direction: 'asc' | 'desc' }>({ key: 'amount', direction: 'desc' });
  const { total, previous } = summary;

  const sorted = [...summary.byCategory].sort((a, b) => {
    const result = SORTERS[sort.key](a, b) || SORTERS.amount(b, a);
    return sort.direction === 'asc' ? result : -result;
  });

  const header = (key: SortKey, label: string, align: 'left' | 'right' = 'right', sx?: object) => (
    <TableCell align={align} sortDirection={sort.key === key ? sort.direction : false} sx={sx}>
      <TableSortLabel
        active={sort.key === key}
        direction={sort.key === key ? sort.direction : FIRST_DIRECTION[key]}
        onClick={() =>
          setSort((s) =>
            s.key === key
              ? { key, direction: s.direction === 'asc' ? 'desc' : 'asc' }
              : { key, direction: FIRST_DIRECTION[key] },
          )
        }
      >
        {label}
      </TableSortLabel>
    </TableCell>
  );

  return (
    <TableContainer>
      <Table size="small" sx={{ '& td, & th': { px: { xs: 1, sm: 2 } } }}>
        <TableHead>
          <TableRow>
            {header('name', 'Category', 'left')}
            {header('count', 'Expenses', 'right', wide)}
            <TableCell sx={{ ...wide, width: '22%' }}>Share</TableCell>
            {header('amount', 'Amount')}
            {header('change', 'vs previous', 'right', wide)}
          </TableRow>
        </TableHead>
        <TableBody>
          {sorted.map((c) => {
            const to = categoryLink(c.category.id);
            return (
              <TableRow
                key={c.category.id}
                hover
                // The whole row is a target; the name is the real link (keyboard, open in new tab).
                onClick={(e) => {
                  if (!(e.target as HTMLElement).closest('a')) void navigate(to);
                }}
                sx={{ cursor: 'pointer', '&:last-child td': { borderBottom: 0 } }}
              >
                <TableCell>
                  <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', minWidth: 0 }}>
                    <CategoryAvatar category={c.category} size={32} />
                    <Box sx={{ minWidth: 0 }}>
                      <Link
                        component={RouterLink}
                        to={to}
                        color="inherit"
                        underline="hover"
                        variant="body2"
                        sx={{ fontWeight: 500, display: 'block' }}
                        noWrap
                      >
                        {c.category.name}
                      </Link>
                      <Stack direction="row" spacing={1} sx={{ ...phoneOnly, alignItems: 'center', mt: 0.25 }}>
                        <Typography variant="caption" color="text.secondary" noWrap>
                          {c.count} {c.count === 1 ? 'expense' : 'expenses'} · {formatShare(c.share)}
                        </Typography>
                        <ChangeChip compact current={c.amount} previous={c.previousAmount} />
                      </Stack>
                    </Box>
                  </Stack>
                </TableCell>
                <TableCell align="right" sx={wide}>
                  {c.count.toLocaleString()}
                </TableCell>
                <TableCell sx={wide}>
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                    <Box sx={{ flex: 1, height: 6, borderRadius: 3, bgcolor: 'action.hover', overflow: 'hidden' }}>
                      <Box sx={{ width: `${c.share * 100}%`, height: '100%', bgcolor: c.category.color }} />
                    </Box>
                    <Typography variant="caption" color="text.secondary" sx={{ width: 32, textAlign: 'right' }}>
                      {formatShare(c.share)}
                    </Typography>
                  </Stack>
                </TableCell>
                <TableCell align="right" sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
                  {formatCurrency(c.amount)}
                </TableCell>
                <TableCell align="right" sx={wide}>
                  <Box sx={{ display: 'inline-flex' }}>
                    <ChangeChip compact current={c.amount} previous={c.previousAmount} />
                  </Box>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
        <TableFooter>
          <TableRow sx={{ '& td': { color: 'text.primary', fontWeight: 600, fontSize: '0.875rem', borderBottom: 0 } }}>
            <TableCell>
              Total
              <Typography variant="caption" color="text.secondary" component="div" sx={phoneOnly}>
                {total.count} {total.count === 1 ? 'expense' : 'expenses'}
              </Typography>
            </TableCell>
            <TableCell align="right" sx={wide}>
              {total.count.toLocaleString()}
            </TableCell>
            <TableCell sx={wide} />
            <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
              {formatCurrency(total.amount)}
            </TableCell>
            <TableCell align="right" sx={wide}>
              <Box sx={{ display: 'inline-flex' }}>
                <ChangeChip compact current={total.amount} previous={previous.amount} />
              </Box>
            </TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    </TableContainer>
  );
}
