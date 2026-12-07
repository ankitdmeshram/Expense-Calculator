import { useState } from 'react';
import { Link as RouterLink } from 'react-router';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { todayISO } from '@/shared/utils/dates';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import { formatDate } from '@/shared/utils/formatDate';
import { useAccounts } from '../hooks/useAccounts';
import { useNetWorth } from '../hooks/useNetWorth';
import { isStale } from '../utils/accounts';
import { NetWorthChart } from './NetWorthChart';

interface NetWorthCardProps {
  /** The Accounts page (routes belong to the app). */
  accountsPath: string;
}

/** Dashboard card: net worth now, its change since last month end, a small trend line, and what's owned/owed. */
export function NetWorthCard({ accountsPath }: NetWorthCardProps) {
  const [today] = useState(todayISO);
  const { data: nw } = useNetWorth(today);
  const { data: accounts } = useAccounts();
  const stale = accounts?.filter((a) => !a.archivedAt && isStale(a, today)).length ?? 0;
  const previous = nw && nw.history.length > 1 ? nw.history[nw.history.length - 2]! : null;
  const change = nw && previous ? Math.round((nw.netWorth - previous.netWorth) * 100) / 100 : null;
  const empty = accounts?.length === 0 && nw?.liabilities === 0;

  return (
    <Card sx={{ height: '100%', p: { xs: 2, sm: 2.5 }, display: 'flex', flexDirection: 'column' }}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
        <Box>
          <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 600 }}>
            Net worth
          </Typography>
          <Typography variant="body2" color="text.secondary">
            What you own minus what you owe
          </Typography>
        </Box>
        <Button size="small" component={RouterLink} to={accountsPath}>
          Accounts
        </Button>
      </Stack>

      {!nw || !accounts ? (
        <Skeleton variant="rounded" height={180} />
      ) : empty ? (
        <Stack spacing={1.5} sx={{ flex: 1, alignItems: 'flex-start', justifyContent: 'center', py: 2 }}>
          <Typography variant="body2" color="text.secondary">
            Add your bank balances, investments and cards to see your net worth and how it changes each month.
          </Typography>
          <Button variant="outlined" size="small" component={RouterLink} to={accountsPath}>
            Add accounts
          </Button>
        </Stack>
      ) : (
        <>
          <Typography variant="h5" component="p" sx={{ fontWeight: 700 }}>
            {formatCurrency(nw.netWorth)}
          </Typography>
          <Typography
            variant="caption"
            component="p"
            sx={{ color: change ? (change > 0 ? 'success.main' : 'error.main') : 'text.secondary', fontWeight: 500 }}
          >
            {change !== null && previous
              ? `${change >= 0 ? '+' : '−'}${formatCurrency(Math.abs(change))} since ${formatDate(previous.date)}`
              : 'Update balances each month to see the trend'}
          </Typography>
          {nw.history.length > 1 && (
            <Box sx={{ mt: 1, mx: -0.5 }}>
              <NetWorthChart history={nw.history} height={90} compact />
            </Box>
          )}
          <Stack direction="row" spacing={3} sx={{ mt: 'auto', pt: 1.5 }}>
            {[
              ['You own', nw.assets],
              ['You owe', nw.liabilities],
            ].map(([label, value]) => (
              <Box key={label}>
                <Typography variant="caption" color="text.secondary" component="div">
                  {label}
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {formatCurrency(value as number)}
                </Typography>
              </Box>
            ))}
          </Stack>
          {stale > 0 && (
            <Typography variant="caption" color="warning.main" component="p" sx={{ mt: 1, fontWeight: 600 }}>
              {stale === 1 ? '1 balance is' : `${stale} balances are`} more than a month old
            </Typography>
          )}
        </>
      )}
    </Card>
  );
}
