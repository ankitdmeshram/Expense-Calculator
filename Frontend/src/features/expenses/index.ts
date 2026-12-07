/**
 * Public API of the expenses feature.
 * Code outside this folder must import from '@/features/expenses' only,
 * never from its internal files.
 */
export { ExpensesView } from './components/ExpensesView';
export { ExpenseFormDialog } from './components/ExpenseFormDialog';
export { useExpenses } from './hooks/useExpenses';
export { expenseService } from './services/expenseService';
export { expenseFiltersSearch } from './utils/expenseFilters';
export { ConditionsBar } from './conditions/ConditionsBar';
export { FilterButton } from './conditions/FilterButton';
export {
  NO_CONDITIONS,
  conditionQuery,
  matchesConditions,
  readConditionSet,
  writeConditionSet,
  type Condition,
  type ConditionSet,
} from './conditions/conditions';
export type {
  AccountOption,
  Expense,
  ExpenseAccount,
  ExpenseFilters,
  ExpenseInput,
  ListExpensesParams,
} from './types/expense.types';
