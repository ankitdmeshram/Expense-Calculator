import { z } from 'zod';
import { USER_ROLES } from '../users/user.types.js';

export const listUsersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1).meta({ description: 'Page number, starting at 1' }),
  pageSize: z.coerce.number().int().min(1).max(100).default(20).meta({ description: 'Items per page (max 100)' }),
  search: z
    .string()
    .trim()
    .max(100)
    .optional()
    .transform((v) => v || undefined)
    .meta({ description: 'Matches name or email (contains)' }),
  role: z.enum(USER_ROLES).optional(),
});

export const userIdParamsSchema = z.object({
  id: z.uuid('Invalid user id'),
});

export const updateRoleSchema = z
  .object({
    role: z.enum(USER_ROLES).meta({ example: 'admin' }),
  })
  .meta({ id: 'UpdateRoleRequest' });

export type UpdateRoleDto = z.infer<typeof updateRoleSchema>;
