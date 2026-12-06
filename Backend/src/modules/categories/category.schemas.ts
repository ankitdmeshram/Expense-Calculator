import { z } from 'zod';
import { CATEGORY_ICONS } from './category.types.js';

/** Body for both create (POST) and update (PUT): an update replaces every field. */
export const categoryBodySchema = z
  .object({
    name: z.string().trim().min(1, 'Name is required').max(50, 'Name is too long').meta({ example: 'Pets' }),
    icon: z.enum(CATEGORY_ICONS, { error: 'Pick an icon' }).meta({ example: 'pets' }),
    color: z
      .string()
      .regex(/^#[0-9a-fA-F]{6}$/, 'Use a colour like #1e88e5')
      .transform((v) => v.toLowerCase())
      .meta({ example: '#00897b' }),
  })
  .meta({ id: 'CategoryRequest' });

/** Built-in ids are short words ('food'), custom ones are UUIDs. */
export const CATEGORY_ID_PATTERN = /^[a-z0-9-]{1,36}$/;
export const categoryIdSchema = z.string().regex(CATEGORY_ID_PATTERN, 'Invalid category id');

export const categoryIdParamsSchema = z.object({ id: categoryIdSchema });

export const categoryRefSchema = z
  .object({
    id: z.string().meta({ example: 'food' }),
    name: z.string().meta({ example: 'Food' }),
    icon: z.string().meta({ example: 'restaurant' }),
    color: z.string().meta({ example: '#ef6c00' }),
  })
  .meta({ id: 'CategoryRef' });

export const publicCategorySchema = categoryRefSchema
  .extend({
    isDefault: z.boolean().meta({ description: 'Built-in categories are shared by everyone and read-only' }),
    expenseCount: z.int().meta({ description: 'How many of your expenses use it', example: 4 }),
  })
  .meta({ id: 'Category' });

export type CategoryDto = z.infer<typeof categoryBodySchema>;
