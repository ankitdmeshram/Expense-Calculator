import { z } from 'zod';
import { isCategoryIconKey, type CategoryIconKey } from '../constants/icons';

// Same rules as the backend (Backend/src/modules/categories/category.schemas.ts).
export const categoryFormSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(50, 'Name is too long'),
  icon: z.custom<CategoryIconKey>((v) => typeof v === 'string' && isCategoryIconKey(v), 'Pick an icon'),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Pick a colour'),
});

export type CategoryFormValues = z.infer<typeof categoryFormSchema>;
