import { Link as RouterLink } from 'react-router';
import Button from '@mui/material/Button';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemAvatar from '@mui/material/ListItemAvatar';
import ListItemText from '@mui/material/ListItemText';
import Skeleton from '@mui/material/Skeleton';
import Typography from '@mui/material/Typography';
import { CategoryAvatar } from '@/features/categories';
import { useExpenses } from '@/features/expenses';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import { formatDate } from '@/shared/utils/formatDate';
import { ChartCard } from './ChartCard';

const COUNT = 5;

/** The latest few expenses (any date), with a link to the full list. */
export function RecentExpenses({ expensesPath, height }: { expensesPath: string; height: number }) {
  const { data, error } = useExpenses(1, COUNT, '');

  return (
    <ChartCard
      title="Recent expenses"
      height={height}
      emptyText={error ?? (data?.items.length === 0 ? 'No expenses yet' : null)}
      action={
        <Button component={RouterLink} to={expensesPath} size="small">
          View all
        </Button>
      }
    >
      <List disablePadding sx={{ minHeight: height }}>
        {data
          ? data.items.map((expense) => (
              <ListItem key={expense.id} disableGutters sx={{ py: 0.75 }}>
                <ListItemAvatar sx={{ minWidth: 48 }}>
                  <CategoryAvatar category={expense.category} size={36} />
                </ListItemAvatar>
                <ListItemText
                  primary={expense.title}
                  secondary={`${formatDate(expense.date)} · ${expense.category.name}`}
                  slotProps={{ primary: { noWrap: true, sx: { fontWeight: 500 } }, secondary: { noWrap: true } }}
                />
                <Typography variant="body2" sx={{ fontWeight: 600, whiteSpace: 'nowrap', ml: 2 }}>
                  {formatCurrency(expense.amount)}
                </Typography>
              </ListItem>
            ))
          : Array.from({ length: COUNT }, (_, i) => <Skeleton key={i} height={52} />)}
      </List>
    </ChartCard>
  );
}
