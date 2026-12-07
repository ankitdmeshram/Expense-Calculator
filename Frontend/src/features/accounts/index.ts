/**
 * Public API of the accounts feature (bank balances, investments, cards; net worth).
 * Code outside this folder must import from '@/features/accounts' only,
 * never from its internal files.
 */
export { AccountsView } from './components/AccountsView';
export { NetWorthCard } from './components/NetWorthCard';
export { useAccountOptions } from './hooks/useAccountOptions';
export type { Account, AccountType, NetWorth } from './types/account.types';
