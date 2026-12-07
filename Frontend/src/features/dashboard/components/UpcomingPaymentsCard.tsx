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
import { CategoryAvatar, type CategoryRef } from '@/features/categories';
import { monthlyPayment, useEmiActions, useLoans } from '@/features/loans';
import { useBillActions, useSubscriptions } from '@/features/subscriptions';
import type { AccountOption } from '@/shared/components/AccountSelect';
import { todayISO } from '@/shared/utils/dates';
import { dueInfo, isUpcoming } from '@/shared/utils/dueDates';
import { formatCurrency } from '@/shared/utils/formatCurrency';

const SHOWN = 5;
const WITHIN_DAYS = 30;
const TONE_COLOR = { overdue: 'error.main', soon: 'warning.main', later: 'text.secondary' } as const;

/** One thing to pay: a subscription bill or a loan EMI. */
interface Payment {
  key: string;
  name: string;
  /** "EMI 24 of 240" for loans. */
  detail?: string;
  category: CategoryRef;
  amount: number;
  dueDate: string;
  pay: () => void;
}

interface UpcomingPaymentsCardProps {
  /** The Subscriptions and Loans pages (routes belong to the app). */
  subscriptionsPath: string;
  loansPath: string;
  /** After something was paid or undone here, so the page's numbers can reload. */
  onChanged?: () => void;
  /** Accounts a bill or EMI can be paid from. */
  accountOptions?: AccountOption[];
}

/**
 * Dashboard card: subscription bills and loan EMIs that are overdue or due in the next 30 days, soonest first,
 * each with "Mark paid", plus what both cost per month.
 */
export function UpcomingPaymentsCard({
  subscriptionsPath,
  loansPath,
  onChanged,
  accountOptions,
}: UpcomingPaymentsCardProps) {
  const subscriptions = useSubscriptions();
  const loans = useLoans();
  const [today] = useState(todayISO);
  const bills = useBillActions(() => {
    subscriptions.refetch();
    onChanged?.();
  }, accountOptions);
  const emis = useEmiActions(() => {
    loans.refetch();
    onChanged?.();
  }, accountOptions);

  const activeSubs = subscriptions.data?.filter((s) => s.status === 'active') ?? [];
  const activeLoans = loans.data?.filter((l) => !l.completed) ?? [];
  const payments: Payment[] = [
    ...activeSubs.map((s) => ({
      key: `s-${s.id}`,
      name: s.name,
      category: s.category,
      amount: s.amount,
      dueDate: s.nextDueDate,
      pay: () => bills.pay(s),
    })),
    ...activeLoans.map((l) => ({
      key: `l-${l.id}`,
      name: l.name,
      detail: `EMI ${l.instalmentsPaid + 1} of ${l.instalments}`,
      category: l.category,
      amount: l.nextAmount ?? l.emi,
      dueDate: l.nextDueDate,
      pay: () => emis.pay(l),
    })),
  ]
    .filter((p) => isUpcoming(p.dueDate, today, WITHIN_DAYS))
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.name.localeCompare(b.name));

  const subsPerMonth = activeSubs.reduce((sum, s) => sum + s.monthlyCost, 0);
  const emiPerMonth = activeLoans.reduce((sum, l) => sum + monthlyPayment(l), 0);

  const loaded = subscriptions.data && loans.data;
  const error = subscriptions.error ?? loans.error;
  const nothingTracked = loaded && subscriptions.data!.length === 0 && loans.data!.length === 0;

  let body;
  if (error && !loaded) {
    body = <Typography color="text.secondary">{error}</Typography>;
  } else if (!loaded) {
    body = Array.from({ length: 3 }, (_, i) => <Skeleton key={i} height={52} />);
  } else if (nothingTracked) {
    body = (
      <Stack spacing={1} sx={{ alignItems: 'flex-start', py: 1 }}>
        <Typography variant="body2" color="text.secondary">
          Add subscriptions (Netflix, gym, insurance…) and loans or card EMIs to see what’s due here.
        </Typography>
        <Stack direction="row" spacing={1}>
          <Button component={RouterLink} to={subscriptionsPath} size="small" variant="outlined">
            Subscriptions
          </Button>
          <Button component={RouterLink} to={loansPath} size="small" variant="outlined">
            Loans
          </Button>
        </Stack>
      </Stack>
    );
  } else if (payments.length === 0) {
    body = (
      <Typography variant="body2" color="text.secondary" sx={{ py: 1 }}>
        Nothing due in the next {WITHIN_DAYS} days.
      </Typography>
    );
  } else {
    body = (
      <List disablePadding>
        {payments.slice(0, SHOWN).map((p) => {
          const due = dueInfo(p.dueDate, today);
          return (
            <ListItem key={p.key} disableGutters sx={{ py: 0.75, gap: 1 }}>
              <ListItemAvatar sx={{ minWidth: 48 }}>
                <CategoryAvatar category={p.category} size={36} />
              </ListItemAvatar>
              <ListItemText
                primary={p.name}
                secondary={due.label}
                slotProps={{
                  primary: { noWrap: true, sx: { fontWeight: 500 } },
                  secondary: {
                    noWrap: true,
                    title: p.detail,
                    sx: { color: TONE_COLOR[due.tone], fontWeight: due.tone === 'later' ? 400 : 600 },
                  },
                }}
              />
              <Stack sx={{ alignItems: 'flex-end', flexShrink: 0 }} spacing={0.5}>
                <Typography variant="body2" sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
                  {formatCurrency(p.amount)}
                </Typography>
                <Button
                  size="small"
                  variant={due.tone === 'later' ? 'outlined' : 'contained'}
                  color={due.tone === 'overdue' ? 'error' : 'primary'}
                  disableElevation
                  onClick={p.pay}
                  sx={{ py: 0, minWidth: 0 }}
                >
                  Mark paid
                </Button>
              </Stack>
            </ListItem>
          );
        })}
        {payments.length > SHOWN && (
          <Typography variant="caption" color="text.secondary">
            +{payments.length - SHOWN} more
          </Typography>
        )}
      </List>
    );
  }

  return (
    <Card sx={{ height: '100%', p: { xs: 2, sm: 2.5 } }}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start', mb: 1, gap: 1 }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 600 }}>
            Upcoming payments
          </Typography>
          {activeSubs.length + activeLoans.length > 0 && (
            <Typography
              variant="body2"
              color="text.secondary"
              noWrap
              title={`Subscriptions ${formatCurrency(subsPerMonth)} · EMIs ${formatCurrency(emiPerMonth)} a month`}
            >
              {formatCurrency(subsPerMonth + emiPerMonth)} / month
            </Typography>
          )}
        </Box>
        {!nothingTracked && (
          <Stack direction="row" sx={{ flexShrink: 0 }}>
            <Button component={RouterLink} to={subscriptionsPath} size="small" sx={{ minWidth: 0 }}>
              Bills
            </Button>
            <Button component={RouterLink} to={loansPath} size="small" sx={{ minWidth: 0 }}>
              Loans
            </Button>
          </Stack>
        )}
      </Stack>
      {body}
      {bills.elements}
      {emis.elements}
    </Card>
  );
}
