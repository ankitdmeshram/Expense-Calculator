import { z } from 'zod';
import { paginationQuerySchema } from '../../shared/validation/pagination.js';
import { USER_ROLES, USER_STATUSES } from '../users/user.types.js';

export const listUsersQuerySchema = paginationQuerySchema.extend({
  search: z
    .string()
    .trim()
    .max(100)
    .optional()
    .transform((v) => v || undefined)
    .meta({ description: 'Matches name or email (contains)' }),
  role: z.enum(USER_ROLES).optional(),
  status: z.enum(USER_STATUSES).optional(),
});

export const userIdParamsSchema = z.object({
  id: z.uuid('Invalid user id'),
});

export const updateRoleSchema = z
  .object({
    role: z.enum(USER_ROLES).meta({ example: 'admin' }),
  })
  .meta({ id: 'UpdateRoleRequest' });

export const updateStatusSchema = z
  .object({
    status: z.enum(USER_STATUSES).meta({ example: 'disabled' }),
  })
  .meta({ id: 'UpdateStatusRequest' });

export const listAuditQuerySchema = paginationQuerySchema.extend({
  targetId: z.uuid('Invalid user id').optional().meta({ description: 'Only actions on this user' }),
});

export type UpdateRoleDto = z.infer<typeof updateRoleSchema>;
export type UpdateStatusDto = z.infer<typeof updateStatusSchema>;
