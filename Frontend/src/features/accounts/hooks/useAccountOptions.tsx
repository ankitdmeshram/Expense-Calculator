import { useMemo } from 'react';
import type { AccountOption } from '@/shared/components/AccountSelect';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import { AccountAvatar } from '../components/AccountAvatar';
import { ACCOUNT_TYPES } from '../utils/accounts';
import { useAccounts } from './useAccounts';

/** The open accounts, as choices for "Paid from" / "Received in" in forms. Stable until the accounts reload. */
export function useAccountOptions(): AccountOption[] {
  const { data } = useAccounts();
  return useMemo(
    () =>
      (data ?? [])
        .filter((a) => !a.archivedAt)
        .map((a) => ({
          id: a.id,
          name: a.name,
          detail: [
            ACCOUNT_TYPES[a.type].label,
            a.liveBalance === null ? null : `${a.kind === 'liability' ? 'owed ' : ''}${formatCurrency(a.liveBalance)}`,
          ]
            .filter(Boolean)
            .join(' · '),
          icon: <AccountAvatar type={a.type} size={28} />,
        })),
    [data],
  );
}
