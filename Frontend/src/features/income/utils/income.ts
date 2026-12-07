import { shiftBillingDate } from '@/shared/utils/dueDates';
import type { Income, IncomeInput } from '../types/income.types';

/** "Add again": the same income a month later (same day of the month, or the month's last day). */
export const nextMonthCopy = (income: Income): IncomeInput => ({
  title: income.title,
  amount: income.amount,
  source: income.source,
  date: shiftBillingDate(income.date, 1, Number(income.date.slice(8, 10))),
  accountId: income.account?.id ?? null,
  note: null,
});

/** "+₹1,25,000.00" style signs for money coming in. */
export const plus = (text: string) => `+${text}`;
