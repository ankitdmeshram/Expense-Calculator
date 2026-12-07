import { paths } from '@/app/router/paths';
import { CategoriesView } from '@/features/categories';
import { expenseFiltersSearch } from '@/features/expenses';

export default function CategoriesPage() {
  return (
    <CategoriesView expensesLink={(category) => paths.expenses + expenseFiltersSearch({ categoryId: category.id })} />
  );
}
