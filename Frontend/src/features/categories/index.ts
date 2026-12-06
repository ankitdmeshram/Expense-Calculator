/**
 * Public API of the categories feature.
 * Code outside this folder must import from '@/features/categories' only,
 * never from its internal files.
 */
export { CategoriesView } from './components/CategoriesView';
export { CategoryAvatar } from './components/CategoryAvatar';
export { CategoryChip } from './components/CategoryChip';
export { CategoryFormDialog } from './components/CategoryFormDialog';
export { CategoryIcon } from './components/CategoryIcon';
export { useCategories } from './hooks/useCategories';
// For other features' mock services only (VITE_USE_MOCK_API=true).
export { mockCategoryStore, MOCK_FALLBACK_CATEGORY_ID } from './services/mockCategoryService';
export type { Category, CategoryInput, CategoryRef } from './types/category.types';
