import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Card from '@mui/material/Card';
import Divider from '@mui/material/Divider';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import AccountBalanceOutlined from '@mui/icons-material/AccountBalanceOutlined';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import { formatDate } from '@/shared/utils/formatDate';
import type { Account } from '../types/account.types';
import { ACCOUNT_TYPES, changeOf, daysSinceUpdate, STALE_DAYS, updatedAgo } from '../utils/accounts';
import { AccountAvatar } from './AccountAvatar';
import { AccountMenu, type AccountActions } from './AccountMenu';

/** A loan being repaid, shown with what is owed (it lives on the Loans page). */
export interface LoanLine {
  id: string;
  name: string;
  outstanding: number;
  emi: number;
}

const LOAN_COLOR = '#3949ab';

/** Shared row layout: avatar, name and details, amount and when, then the menu (or nothing). */
const ROW = {
  display: 'grid',
  gridTemplateColumns: 'auto minmax(0, 1fr) auto 34px',
  alignItems: 'center',
  columnGap: 1.5,
  width: '100%',
  px: 2,
  py: 1.25,
  textAlign: 'left',
} as const;

interface AccountListCardProps extends AccountActions {
  title: string;
  /** Sum of what counts in net worth. */
  total: number;
  accounts: Account[];
  loans?: LoanLine[];
  loansPath?: string;
  today: string;
  empty: ReactNode;
}

/** One side of the balance sheet: what you own, or what you owe (loans included). */
export function AccountListCard({
  title,
  total,
  accounts,
  loans = [],
  loansPath,
  today,
  empty,
  ...actions
}: AccountListCardProps) {
  const count = accounts.length + loans.length;
  return (
    <Card sx={{ height: '100%' }}>
      <Stack direction="row" sx={{ alignItems: 'baseline', justifyContent: 'space-between', px: 2, pt: 2, pb: 1.5 }}>
        <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 600 }}>
          {title}
          {count > 0 && (
            <Typography component="span" variant="body2" color="text.secondary" sx={{ ml: 1 }}>
              {count}
            </Typography>
          )}
        </Typography>
        {count > 0 && (
          <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
            {formatCurrency(total)}
          </Typography>
        )}
      </Stack>
      <Divider />
      {count === 0 ? (
        <Box sx={{ px: 2, py: 3 }}>{empty}</Box>
      ) : (
        <Stack divider={<Divider />}>
          {accounts.map((account) => (
            <AccountRow key={account.id} account={account} today={today} {...actions} />
          ))}
          {loans.map((loan) => (
            <ButtonBase key={loan.id} component={RouterLink} to={loansPath ?? '#'} sx={ROW}>
              <Avatar sx={{ width: 40, height: 40, bgcolor: alpha(LOAN_COLOR, 0.14), color: LOAN_COLOR }}>
                <AccountBalanceOutlined sx={{ fontSize: 22 }} />
              </Avatar>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
                  {loan.name}
                </Typography>
                <Typography variant="caption" color="text.secondary" component="div" noWrap>
                  Loan · EMI {formatCurrency(loan.emi)}/mo
                </Typography>
              </Box>
              <Box sx={{ textAlign: 'right' }}>
                <Typography variant="body2" sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
                  {formatCurrency(loan.outstanding)}
                </Typography>
                <Typography variant="caption" color="text.secondary" component="div" noWrap>
                  From Loans & EMIs
                </Typography>
              </Box>
              <Box />
            </ButtonBase>
          ))}
        </Stack>
      )}
    </Card>
  );
}

function AccountRow({ account, today, ...actions }: AccountActions & { account: Account; today: string }) {
  const days = daysSinceUpdate(account, today);
  const stale = !account.archivedAt && (days ?? Infinity) > STALE_DAYS;
  const change = changeOf(account);
  const moved = account.since.count > 0;
  const shown = account.liveBalance ?? account.balance;
  // Up is good for what you own, bad for what you owe.
  const good = change !== null && change !== 0 && change > 0 === (account.kind === 'asset');
  const details = [
    ACCOUNT_TYPES[account.type].label,
    account.institution,
    account.includeInNetWorth ? null : 'not in net worth',
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Box sx={{ position: 'relative', opacity: account.archivedAt ? 0.7 : 1 }}>
      <ButtonBase
        onClick={() => actions.onHistory(account)}
        aria-label={`Balance history of ${account.name}`}
        sx={{ ...ROW, '&:hover': { bgcolor: 'action.hover' } }}
      >
        <AccountAvatar type={account.type} />
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
            {account.name}
          </Typography>
          <Typography variant="caption" color="text.secondary" component="div" noWrap>
            {details}
          </Typography>
        </Box>
        <Box sx={{ textAlign: 'right' }}>
          <Typography variant="body2" sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
            {shown === null ? '—' : formatCurrency(shown)}
          </Typography>
          <Typography
            variant="caption"
            component="div"
            noWrap
            title={
              account.balanceDate
                ? [
                    `${formatCurrency(account.balance ?? 0)} entered on ${formatDate(account.balanceDate)}`,
                    account.since.moneyOut ? `${formatCurrency(account.since.moneyOut)} out since` : null,
                    account.since.moneyIn ? `${formatCurrency(account.since.moneyIn)} in since` : null,
                  ]
                    .filter(Boolean)
                    .join(', ')
                : undefined
            }
            sx={{ color: stale ? 'warning.main' : 'text.secondary', fontWeight: stale ? 600 : 400 }}
          >
            {change !== null && change !== 0 && !stale && !moved && (
              // Phones: no room; the history has it.
              <Box
                component="span"
                sx={{ display: { xs: 'none', sm: 'inline' }, color: good ? 'success.main' : 'error.main', mr: 0.75 }}
              >
                {change > 0 ? '▲' : '▼'} {formatCurrency(Math.abs(change))}
              </Box>
            )}
            {days === null
              ? 'No balance'
              : stale
                ? `Updated ${updatedAgo(days)}`
                : moved
                  ? `${formatDate(account.balanceDate!)} + ${account.since.count} ${account.since.count === 1 ? 'entry' : 'entries'}`
                  : formatDate(account.balanceDate!)}
          </Typography>
        </Box>
        <Box />
      </ButtonBase>
      {/* Outside the row's button (no nested buttons); sits in the row's last column. */}
      <Box sx={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)' }}>
        <AccountMenu account={account} {...actions} />
      </Box>
    </Box>
  );
}
