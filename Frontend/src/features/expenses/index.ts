/**
 * Public API of the expenses feature.
 * Code outside this folder must import from '@/features/expenses' only,
 * never from its internal files.
 */
export { ExpensesView } from './components/ExpensesView';
export { ExpenseFormDialog } from './components/ExpenseFormDialog';
export type { Expense, ExpenseInput, ListExpensesParams } from './types/expense.types';
