import type { SvgIconComponent } from '@mui/icons-material';
import CategoryOutlined from '@mui/icons-material/CategoryOutlined';
import DirectionsCarOutlined from '@mui/icons-material/DirectionsCarOutlined';
import HomeOutlined from '@mui/icons-material/HomeOutlined';
import LocalHospitalOutlined from '@mui/icons-material/LocalHospitalOutlined';
import MovieOutlined from '@mui/icons-material/MovieOutlined';
import RestaurantOutlined from '@mui/icons-material/RestaurantOutlined';
import ShoppingBagOutlined from '@mui/icons-material/ShoppingBagOutlined';
import BoltOutlined from '@mui/icons-material/BoltOutlined';
import type { ExpenseCategory } from '../types/expense.types';

export interface CategoryInfo {
  value: ExpenseCategory;
  label: string;
  icon: SvgIconComponent;
}

/** Display order in pickers and filters. */
export const EXPENSE_CATEGORIES: CategoryInfo[] = [
  { value: 'food', label: 'Food', icon: RestaurantOutlined },
  { value: 'transport', label: 'Transport', icon: DirectionsCarOutlined },
  { value: 'housing', label: 'Housing', icon: HomeOutlined },
  { value: 'utilities', label: 'Utilities', icon: BoltOutlined },
  { value: 'shopping', label: 'Shopping', icon: ShoppingBagOutlined },
  { value: 'health', label: 'Health', icon: LocalHospitalOutlined },
  { value: 'entertainment', label: 'Entertainment', icon: MovieOutlined },
  { value: 'other', label: 'Other', icon: CategoryOutlined },
];

export const categoryInfo = (value: ExpenseCategory): CategoryInfo =>
  EXPENSE_CATEGORIES.find((c) => c.value === value) ?? EXPENSE_CATEGORIES[EXPENSE_CATEGORIES.length - 1]!;
