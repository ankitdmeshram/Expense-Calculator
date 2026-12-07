import type { ReactNode } from 'react';
import type { ID } from '@/shared/types/common';

/**
 * An account a form offers ("Paid from", "Received in"). Built by the accounts feature (`useAccountOptions`) and passed
 * in by pages, so features with forms don't depend on accounts.
 */
export interface AccountOption {
  id: ID;
  name: string;
  /** Under the name, e.g. "Bank account · ₹1,25,000". */
  detail?: string;
  icon?: ReactNode;
}

/**
 * `options` plus `current` when it isn't one of them (a record kept on an account archived since), so an edit form
 * can still show it.
 */
export function withAccount(options: AccountOption[], current?: { id: ID; name: string } | null): AccountOption[] {
  return current && !options.some((a) => a.id === current.id)
    ? [...options, { id: current.id, name: current.name, detail: 'Archived' }]
    : options;
}
