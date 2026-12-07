/**
 * Public API of the income feature (salary, interest, refunds… and cash flow).
 * Code outside this folder must import from '@/features/income' only,
 * never from its internal files.
 */
export { IncomeView } from './components/IncomeView';
export { CashFlowCard } from './components/CashFlowCard';
export { IncomeFormDialog } from './components/IncomeFormDialog';
export type { Income, IncomeSource } from './types/income.types';
