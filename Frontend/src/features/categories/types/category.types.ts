import type { ID } from '@/shared/types/common';
import type { CategoryIconKey } from '../constants/icons';

export interface Category {
  /** Built-ins use readable ids ('food'); your own categories use UUIDs. */
  id: ID;
  name: string;
  /** Usually a CategoryIconKey; unknown keys fall back to a generic icon. */
  icon: string;
  /** '#rrggbb' */
  color: string;
  /** Built-in: shared by everyone, can't be changed or deleted. */
  isDefault: boolean;
  /** How many of your expenses use it. */
  expenseCount: number;
}

/** The short form embedded in each expense. */
export type CategoryRef = Pick<Category, 'id' | 'name' | 'icon' | 'color'>;

/** Payload for creating or updating one of your categories. */
export interface CategoryInput {
  name: string;
  icon: CategoryIconKey;
  color: string;
}
