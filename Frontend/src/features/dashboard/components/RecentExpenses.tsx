import { useState } from 'react';
import { Link as RouterLink } from 'react-router';
import Button from '@mui/material/Button';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemAvatar from '@mui/material/ListItemAvatar';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import Skeleton from '@mui/material/Skeleton';
import Typography from '@mui/material/Typography';
import { CategoryAvatar, useCategories } from '@/features/categories';
import {
  ExpenseFormDialog,
  useExpenses,
  type AccountOption,
  type ConditionSet,
  type Expense,
} from '@/features/expenses';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import { formatDate } from '@/shared/utils/formatDate';
import { ChartCard } from './ChartCard';

const COUNT = 5;

interface RecentExpensesProps {
  expensesPath: string;
  height: number;
  /** Bump it to reload the list (e.g. after an expense was added elsewhere on the page). */
  reloadToken?: number;
  /** The dashboard's filter: only matching expenses are listed. */
  conditions?: ConditionSet;
  /** After an expense was edited here, so the numbers and charts can reload. */
  onChanged?: () => void;
  /** Accounts an expense can be paid from. */
  accountOptions?: AccountOption[];
}

/** The latest few expenses (any date), with a link to the full list. Tap one to edit it. */
export function RecentExpenses({
  expensesPath,
  height,
  reloadToken = 0,
  conditions,
  onChanged,
  accountOptions,
}: RecentExpensesProps) {
  const filtered = !!conditions?.conditions.length;
  const { data, error, refetch } = useExpenses(1, COUNT, filtered ? { conditions } : {});
  const [seenToken, setSeenToken] = useState(reloadToken);
  if (seenToken !== reloadToken) {
    setSeenToken(reloadToken);
    refetch();
  }
  const [editing, setEditing] = useState<Expense | null>(null);
  // Only needed once the edit dialog opens; cheap, and the dialog lists them.
  const { data: categories = [], refetch: refetchCategories } = useCategories();

  return (
    <ChartCard
      title="Recent expenses"
      subtitle={filtered ? 'Matching the filter' : undefined}
      height={height}
      emptyText={
        error ?? (data?.items.length === 0 ? (filtered ? 'Nothing matches the filter' : 'No expenses yet') : null)
      }
      action={
        <Button component={RouterLink} to={expensesPath} size="small">
          View all
        </Button>
      }
    >
      <List disablePadding sx={{ minHeight: height }}>
        {data
          ? data.items.map((expense) => (
              <ListItem key={expense.id} disablePadding>
                {/* Negative margin + equal padding: the hover background grows around the row, which stays aligned. */}
                <ListItemButton
                  onClick={() => setEditing(expense)}
                  aria-label={`Edit ${expense.title}, ${formatCurrency(expense.amount)}, ${formatDate(expense.date)}`}
                  sx={{ py: 0.75, px: 1, mx: -1, borderRadius: 1 }}
                >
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
                </ListItemButton>
              </ListItem>
            ))
          : Array.from({ length: COUNT }, (_, i) => <Skeleton key={i} height={52} />)}
      </List>

      <ExpenseFormDialog
        open={!!editing}
        expense={editing}
        categories={categories}
        accounts={accountOptions}
        onCategoryCreated={refetchCategories}
        onClose={() => setEditing(null)}
        onSaved={() => {
          setEditing(null);
          refetch();
          onChanged?.();
        }}
      />
    </ChartCard>
  );
}
