import { z } from 'zod';
import { bearerAuth, errorResponse, jsonResponse, registry } from '../../docs/registry.js';
import { publicUserSchema } from '../users/user.schemas.js';
import { listUsersQuerySchema, updateRoleSchema, userIdParamsSchema } from './admin.schemas.js';

const tags = ['Admin'];
const security = [{ [bearerAuth.name]: [] }];
const authErrors = {
  401: errorResponse('Missing, invalid or expired token'),
  403: errorResponse('Signed in, but not an admin'),
};

const userPageSchema = z
  .object({
    items: z.array(publicUserSchema),
    total: z.number().int().meta({ example: 42 }),
    page: z.number().int().meta({ example: 1 }),
    pageSize: z.number().int().meta({ example: 20 }),
  })
  .meta({ id: 'UserPage' });

registry.registerPath({
  method: 'get',
  path: '/admin/users',
  tags,
  security,
  summary: 'List users',
  description: 'Newest first. Filter by role, search by name or email.',
  request: { query: listUsersQuerySchema },
  responses: { 200: jsonResponse('A page of users', userPageSchema), ...authErrors, 422: errorResponse('Invalid query') },
});

registry.registerPath({
  method: 'get',
  path: '/admin/users/{id}',
  tags,
  security,
  summary: 'Get a user',
  request: { params: userIdParamsSchema },
  responses: { 200: jsonResponse('The user', publicUserSchema), ...authErrors, 404: errorResponse('User not found') },
});

registry.registerPath({
  method: 'patch',
  path: '/admin/users/{id}/role',
  tags,
  security,
  summary: "Change a user's role",
  description: "You can't remove your own admin role, and there must always be at least one admin.",
  request: { params: userIdParamsSchema, body: { content: { 'application/json': { schema: updateRoleSchema } } } },
  responses: {
    200: jsonResponse('Updated user', publicUserSchema),
    400: errorResponse('Tried to demote yourself'),
    ...authErrors,
    404: errorResponse('User not found'),
    409: errorResponse('Would remove the last admin'),
    422: errorResponse('Validation failed'),
  },
});

registry.registerPath({
  method: 'delete',
  path: '/admin/users/{id}',
  tags,
  security,
  summary: 'Delete a user',
  request: { params: userIdParamsSchema },
  responses: {
    204: { description: 'Deleted' },
    400: errorResponse('Tried to delete yourself'),
    ...authErrors,
    404: errorResponse('User not found'),
    409: errorResponse('Would remove the last admin'),
  },
});
