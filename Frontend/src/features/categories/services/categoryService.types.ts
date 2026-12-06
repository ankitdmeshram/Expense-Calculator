import type { ID } from '@/shared/types/common';
import type { Category, CategoryInput } from '../types/category.types';

/** Contract every category implementation (HTTP, mock) must satisfy. Always the signed-in user's view. */
export interface CategoryService {
  /** Built-ins first, then your own by name. */
  list(signal?: AbortSignal): Promise<Category[]>;
  create(input: CategoryInput): Promise<Category>;
  update(id: ID, input: CategoryInput): Promise<Category>;
  /** Its expenses move to "Other". */
  remove(id: ID): Promise<void>;
}
