import Chip from '@mui/material/Chip';
import type { Subscription } from '../types/subscription.types';
import { dueInfo } from '../utils/billing';

/** "Overdue by 3 days" (red), "Due today" / "In 5 days" (amber), a date (plain); or Paused/Cancelled. */
export function DueChip({ subscription, today }: { subscription: Subscription; today: string }) {
  if (subscription.status !== 'active') {
    return <Chip size="small" label={subscription.status === 'paused' ? 'Paused' : 'Cancelled'} variant="outlined" />;
  }
  const { label, tone } = dueInfo(subscription.nextDueDate, today);
  return (
    <Chip
      size="small"
      label={label}
      color={tone === 'overdue' ? 'error' : tone === 'soon' ? 'warning' : 'default'}
      variant={tone === 'later' ? 'outlined' : 'filled'}
    />
  );
}
