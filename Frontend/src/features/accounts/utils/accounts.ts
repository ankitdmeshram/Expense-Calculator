import type { SvgIconComponent } from '@mui/icons-material';
import AccountBalanceOutlined from '@mui/icons-material/AccountBalanceOutlined';
import AccountBalanceWalletOutlined from '@mui/icons-material/AccountBalanceWalletOutlined';
import CategoryOutlined from '@mui/icons-material/CategoryOutlined';
import CreditCardOutlined from '@mui/icons-material/CreditCardOutlined';
import DiamondOutlined from '@mui/icons-material/DiamondOutlined';
import HandshakeOutlined from '@mui/icons-material/HandshakeOutlined';
import HomeWorkOutlined from '@mui/icons-material/HomeWorkOutlined';
import LockClockOutlined from '@mui/icons-material/LockClockOutlined';
import MoneyOffOutlined from '@mui/icons-material/MoneyOffOutlined';
import PaymentsOutlined from '@mui/icons-material/PaymentsOutlined';
import ReceiptOutlined from '@mui/icons-material/ReceiptOutlined';
import SavingsOutlined from '@mui/icons-material/SavingsOutlined';
import ShowChartOutlined from '@mui/icons-material/ShowChartOutlined';
import { daysInclusive } from '@/shared/utils/dateRange';
import type { Account, AccountKind, AccountType } from '../types/account.types';

interface TypeInfo {
  label: string;
  /** Under the name in the type menu. */
  hint: string;
  icon: SvgIconComponent;
  color: string;
  kind: AccountKind;
}

/** Every account type, in the order they are listed (assets, then liabilities). */
export const ACCOUNT_TYPES: Record<AccountType, TypeInfo> = {
  bank: {
    label: 'Bank account',
    hint: 'Savings or current',
    icon: AccountBalanceOutlined,
    color: '#1e88e5',
    kind: 'asset',
  },
  cash: { label: 'Cash', hint: 'In hand', icon: PaymentsOutlined, color: '#43a047', kind: 'asset' },
  wallet: {
    label: 'Wallet',
    hint: 'Paytm, Amazon Pay, UPI Lite…',
    icon: AccountBalanceWalletOutlined,
    color: '#00897b',
    kind: 'asset',
  },
  deposit: {
    label: 'Deposit',
    hint: 'Fixed or recurring deposit',
    icon: SavingsOutlined,
    color: '#5e35b1',
    kind: 'asset',
  },
  retirement: { label: 'Retirement', hint: 'PPF, EPF, NPS', icon: LockClockOutlined, color: '#6d4c41', kind: 'asset' },
  investment: {
    label: 'Investments',
    hint: 'Mutual funds, stocks',
    icon: ShowChartOutlined,
    color: '#3949ab',
    kind: 'asset',
  },
  gold: { label: 'Gold', hint: 'Jewellery, coins, gold funds', icon: DiamondOutlined, color: '#f9a825', kind: 'asset' },
  property: { label: 'Property', hint: 'Home, land', icon: HomeWorkOutlined, color: '#8d6e63', kind: 'asset' },
  lent: { label: 'Money lent', hint: 'Owed to you', icon: HandshakeOutlined, color: '#00acc1', kind: 'asset' },
  other_asset: {
    label: 'Other asset',
    hint: 'Anything else you own',
    icon: CategoryOutlined,
    color: '#757575',
    kind: 'asset',
  },
  credit_card: {
    label: 'Credit card',
    hint: 'What you owe on it',
    icon: CreditCardOutlined,
    color: '#e53935',
    kind: 'liability',
  },
  borrowed: {
    label: 'Money borrowed',
    hint: 'From family or friends',
    icon: MoneyOffOutlined,
    color: '#f4511e',
    kind: 'liability',
  },
  other_liability: {
    label: 'Other liability',
    hint: 'Anything else you owe',
    icon: ReceiptOutlined,
    color: '#8e24aa',
    kind: 'liability',
  },
};

export const ACCOUNT_TYPE_KEYS = Object.keys(ACCOUNT_TYPES) as AccountType[];
export const kindOf = (type: AccountType) => ACCOUNT_TYPES[type].kind;

/** A balance older than this needs updating. */
export const STALE_DAYS = 30;

/** Days since its latest balance (0: entered today); null without one. */
export const daysSinceUpdate = (account: Account, today: string) =>
  account.balanceDate ? Math.max(daysInclusive(account.balanceDate, today) - 1, 0) : null;

export const isStale = (account: Account, today: string) => (daysSinceUpdate(account, today) ?? Infinity) > STALE_DAYS;

/** "Today", "Yesterday", "5 days ago", "3 months ago". */
export function updatedAgo(days: number): string {
  if (days === 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 60) return `${days} days ago`;
  const months = Math.round(days / 30.44);
  return months < 24 ? `${months} months ago` : `${Math.round(days / 365.25)} years ago`;
}

/** Change since the previous balance; null without one. */
export const changeOf = (account: Account) =>
  account.balance !== null && account.previousBalance !== null
    ? Math.round((account.balance - account.previousBalance) * 100) / 100
    : null;

/** A number as typed into a form: '1250', '-300.5'. */
export const moneyText = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2));

/** Sum, kept to the paisa. */
export const total = (values: number[]) => Math.round(values.reduce((s, v) => s + v * 100, 0)) / 100;

/** The pay action of what you owe: a card bill, money borrowed paid back. */
export const payLabel = (account: Account) =>
  account.type === 'credit_card' ? 'Pay card bill' : account.type === 'borrowed' ? 'Pay back' : 'Pay';
