/**
 * Public API of the expenses feature.
 * Code outside this folder must import from '@/features/expenses' only,
 * never from its internal files.
 */
export { ExpensesView } from './components/ExpensesView';
export { AddExpenseDialog } from './components/AddExpenseDialog';
export { EXPENSE_CATEGORIES, categoryInfo } from './constants/categories';
export type { Expense, ExpenseCategory, CreateExpenseInput, ListExpensesParams } from './types/expense.types';
