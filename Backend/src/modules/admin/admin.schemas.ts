import { z } from 'zod';
import { paginationQuerySchema } from '../../shared/validation/pagination.js';
import { USER_ROLES } from '../users/user.types.js';

export const listUsersQuerySchema = paginationQuerySchema.extend({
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
