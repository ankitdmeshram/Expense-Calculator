import { useQuery } from '@/shared/hooks/useQuery';
import { categoryService } from '../services/categoryService';

/** Every category the signed-in user can use (built-in + own); reloads on `refetch()`. */
export function useCategories() {
  return useQuery('categories', (signal) => categoryService.list(signal));
}
