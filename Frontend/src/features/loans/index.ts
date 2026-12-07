/**
 * Public API of the loans feature.
 * Code outside this folder must import from '@/features/loans' only,
 * never from its internal files.
 */
export { LoansView } from './components/LoansView';
export { useEmiActions } from './hooks/useEmiActions';
export { useLoans } from './hooks/useLoans';
export { monthlyPayment } from './utils/loans';
export type { Loan, LoanType } from './types/loan.types';
