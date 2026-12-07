import { useState } from 'react';
import { Link as RouterLink } from 'react-router';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemAvatar from '@mui/material/ListItemAvatar';
import ListItemText from '@mui/material/ListItemText';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { CategoryAvatar } from '@/features/categories';
import { todayISO } from '@/shared/utils/dates';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import { useBillActions } from '../hooks/useBillActions';
import { useSubscriptions } from '../hooks/useSubscriptions';
import { isUpcoming } from '../utils/billing';
import { DueChip } from './DueChip';

const SHOWN = 5;
const WITHIN_DAYS = 30;

interface UpcomingBillsCardProps {
  /** The Subscriptions page (routes belong to the app). */
  subscriptionsPath: string;
  /** After a bill was paid/skipped/undone here, so the page's numbers can reload. */
  onChanged?: () => void;
}

/** Dashboard card: overdue bills and those due in the next 30 days, each with "Mark paid". */
export function UpcomingBillsCard({ subscriptionsPath, onChanged }: UpcomingBillsCardProps) {
  const { data, error, refetch } = useSubscriptions();
  const [today] = useState(todayISO);
  const actions = useBillActions(() => {
    refetch();
    onChanged?.();
  });

  const active = data?.filter((s) => s.status === 'active') ?? [];
  const due = active.filter((s) => isUpcoming(s.nextDueDate, today, WITHIN_DAYS));
  const perMonth = active.reduce((sum, s) => sum + s.monthlyCost, 0);

  let body;
  if (error) {
    body = <Typography color="text.secondary">{error}</Typography>;
  } else if (!data) {
    body = Array.from({ length: 3 }, (_, i) => <Skeleton key={i} height={52} />);
  } else if (data.length === 0) {
    body = (
      <Stack spacing={1} sx={{ alignItems: 'flex-start', py: 1 }}>
        <Typography variant="body2" color="text.secondary">
          Add Netflix, your gym, insurance… to see their bills here.
        </Typography>
        <Button component={RouterLink} to={subscriptionsPath} size="small" variant="outlined">
          Add subscriptions
        </Button>
      </Stack>
    );
  } else if (due.length === 0) {
    body = (
      <Typography variant="body2" color="text.secondary" sx={{ py: 1 }}>
        No bills in the next {WITHIN_DAYS} days.
      </Typography>
    );
  } else {
    body = (
      <List disablePadding>
        {due.slice(0, SHOWN).map((s) => (
          <ListItem key={s.id} disableGutters sx={{ py: 0.75, gap: 1 }}>
            <ListItemAvatar sx={{ minWidth: 48 }}>
              <CategoryAvatar category={s.category} size={36} />
            </ListItemAvatar>
            <ListItemText
              primary={s.name}
              secondary={<DueChip subscription={s} today={today} />}
              slotProps={{
                primary: { noWrap: true, sx: { fontWeight: 500 } },
                secondary: { component: 'div', sx: { mt: 0.25 } },
              }}
            />
            <Stack sx={{ alignItems: 'flex-end', flexShrink: 0 }} spacing={0.5}>
              <Typography variant="body2" sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
                {formatCurrency(s.amount)}
              </Typography>
              <Button size="small" variant="outlined" onClick={() => actions.pay(s)} sx={{ py: 0, minWidth: 0 }}>
                Mark paid
              </Button>
            </Stack>
          </ListItem>
        ))}
        {due.length > SHOWN && (
          <Typography variant="caption" color="text.secondary">
            +{due.length - SHOWN} more
          </Typography>
        )}
      </List>
    );
  }

  return (
    <Card sx={{ height: '100%', p: { xs: 2, sm: 2.5 } }}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start', mb: 1, gap: 1 }}>
        <Box>
          <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 600 }}>
            Upcoming bills
          </Typography>
          {active.length > 0 && (
            <Typography variant="body2" color="text.secondary">
              Subscriptions {formatCurrency(perMonth)} / month
            </Typography>
          )}
        </Box>
        <Button component={RouterLink} to={subscriptionsPath} size="small">
          View all
        </Button>
      </Stack>
      {body}
      {actions.elements}
    </Card>
  );
}
