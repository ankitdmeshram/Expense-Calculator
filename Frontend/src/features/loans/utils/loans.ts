import type { SvgIconComponent } from '@mui/icons-material';
import AccountBalanceOutlined from '@mui/icons-material/AccountBalanceOutlined';
import CreditCardOutlined from '@mui/icons-material/CreditCardOutlined';
import DiamondOutlined from '@mui/icons-material/DiamondOutlined';
import DirectionsCarOutlined from '@mui/icons-material/DirectionsCarOutlined';
import HomeOutlined from '@mui/icons-material/HomeOutlined';
import PersonOutline from '@mui/icons-material/PersonOutlineOutlined';
import SchoolOutlined from '@mui/icons-material/SchoolOutlined';
import { shiftBillingDate } from '@/shared/utils/dueDates';
import type { Loan, LoanType } from '../types/loan.types';
import { amortize, standing } from './amortization';

export const LOAN_TYPES: Record<LoanType, { label: string; icon: SvgIconComponent }> = {
  home: { label: 'Home loan', icon: HomeOutlined },
  car: { label: 'Car loan', icon: DirectionsCarOutlined },
  personal: { label: 'Personal loan', icon: PersonOutline },
  education: { label: 'Education loan', icon: SchoolOutlined },
  gold: { label: 'Gold loan', icon: DiamondOutlined },
  card_emi: { label: 'Credit card EMI', icon: CreditCardOutlined },
  other: { label: 'Other loan', icon: AccountBalanceOutlined },
};
export const LOAN_TYPE_KEYS = Object.keys(LOAN_TYPES) as LoanType[];

/** "20 years", "1 year 6 months", "9 months". */
export function tenureLabel(months: number): string {
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const part = (n: number, unit: string) => `${n} ${unit}${n === 1 ? '' : 's'}`;
  if (!years) return part(rest, 'month');
  return rest ? `${part(years, 'year')} ${part(rest, 'month')}` : part(years, 'year');
}

/** What a loan costs each month: its EMI, or a flexi loan's next due (estimated). */
export const monthlyPayment = (loan: Pick<Loan, 'emi' | 'flexi' | 'nextAmount'>) =>
  loan.flexi ? (loan.nextAmount ?? 0) : loan.emi;

/** "8.5%", or "No-cost" for 0%. */
export const rateLabel = (rate: number) => (rate === 0 ? 'No-cost' : `${rate}%`);

/** "Dec 2044". */
export const monthYear = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString(undefined, { month: 'short', year: 'numeric', timeZone: 'UTC' });

export interface ScheduleRow {
  number: number;
  date: string;
  payment: number;
  principal: number;
  interest: number;
  balance: number;
}

/** Every EMI with its date. */
export function loanSchedule(loan: {
  /** What the EMIs are on (the amount disbursed, else sanctioned). */
  amountLent: number;
  annualRate: number;
  tenureMonths: number;
  emi: number;
  firstEmiDate: string;
  emiDay: number;
}): ScheduleRow[] {
  return amortize(loan.amountLent, loan.annualRate, loan.tenureMonths, loan.emi).map((row) => ({
    ...row,
    date: shiftBillingDate(loan.firstEmiDate, row.number - 1, loan.emiDay),
  }));
}

/** Where a loan with these terms stands after `paid` EMIs (the form's preview, the mock service). */
export function previewLoan(
  terms: { principal: number; annualRate: number; tenureMonths: number; emi: number },
  paid: number,
) {
  const schedule = amortize(terms.principal, terms.annualRate, terms.tenureMonths, terms.emi);
  return { instalments: schedule.length, schedule, ...standing(schedule, Math.min(paid, schedule.length)) };
}
