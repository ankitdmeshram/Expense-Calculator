// Icon keys the frontend knows how to draw. Keep in sync with
// Frontend/src/features/categories/constants/icons.ts
export const CATEGORY_ICONS = [
  'restaurant',
  'coffee',
  'groceries',
  'car',
  'fuel',
  'flight',
  'home',
  'bolt',
  'phone',
  'wifi',
  'shopping_bag',
  'clothes',
  'hospital',
  'fitness',
  'spa',
  'school',
  'child',
  'pets',
  'movie',
  'games',
  'music',
  'gift',
  'savings',
  'work',
  'tools',
  'bill',
  'subscription',
  'loan',
  'category',
] as const;
export type CategoryIcon = (typeof CATEGORY_ICONS)[number];

/** Built-in category that a deleted category's expenses move to. */
export const FALLBACK_CATEGORY_ID = 'other';
/** Upper bound on custom categories per user, to keep pickers usable and stop abuse. */
export const MAX_CUSTOM_CATEGORIES = 100;

export interface CategoryEntity {
  id: string;
  /** null for built-in categories (shared by everyone, read-only). */
  userId: string | null;
  name: string;
  icon: string;
  color: string;
  /** How many of the requesting user's expenses use it. */
  expenseCount: number;
}

/** Shape returned by the API. */
export interface PublicCategory {
  id: string;
  name: string;
  icon: string;
  color: string;
  isDefault: boolean;
  expenseCount: number;
}

/** The short form embedded in each expense. */
export type CategoryRef = Pick<PublicCategory, 'id' | 'name' | 'icon' | 'color'>;

/** Every editable field of a custom category. */
export interface CategoryData {
  name: string;
  icon: CategoryIcon;
  color: string;
}

export const toPublicCategory = ({ userId, ...category }: CategoryEntity): PublicCategory => ({
  ...category,
  isDefault: userId === null,
});
