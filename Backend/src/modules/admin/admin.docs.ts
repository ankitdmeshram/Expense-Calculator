import { z } from 'zod';
import { bearerAuth, errorResponse, jsonResponse, registry } from '../../docs/registry.js';
import { paginatedSchema } from '../../shared/validation/pagination.js';
import { adminUserSchema } from '../users/user.schemas.js';
import {
  listAuditQuerySchema,
  listUsersQuerySchema,
  updateRoleSchema,
  updateStatusSchema,
  userIdParamsSchema,
} from './admin.schemas.js';

const tags = ['Admin'];
const security = [{ [bearerAuth.name]: [] }];
const authErrors = {
  401: errorResponse('Missing, invalid or expired token'),
  403: errorResponse('Signed in, but not an admin'),
  429: errorResponse('Too many requests (300 per 15 minutes per IP)'),
};

const userPageSchema = paginatedSchema(adminUserSchema, 'AdminUserPage');

const auditEntrySchema = z
  .object({
    id: z.uuid(),
    actorId: z.uuid().nullable().meta({ description: 'null if the admin was since deleted' }),
    actorEmail: z.string(),
    action: z.enum(['user.role_changed', 'user.disabled', 'user.enabled', 'user.deleted']),
    targetId: z.uuid().nullable(),
    targetEmail: z.string().nullable(),
    details: z.record(z.string(), z.unknown()).nullable().meta({ example: { from: 'user', to: 'admin' } }),
    createdAt: z.iso.datetime(),
  })
  .meta({ id: 'AuditEntry' });

const trendSchema = z.object({
  current: z.number().int().meta({ description: 'Last 30 days' }),
  previous: z.number().int().meta({ description: 'The 30 days before that' }),
});

const overviewSchema = z
  .object({
    users: z.object({ total: z.number().int(), admins: z.number().int(), disabled: z.number().int() }),
    newUsers: trendSchema.meta({ description: 'Sign-ups' }),
    activeUsers: trendSchema.meta({ description: 'Users who recorded an expense or income' }),
    entries: trendSchema.meta({ description: 'Expenses and incomes recorded' }),
    signupsByWeek: z
      .array(z.object({ weekStart: z.iso.date(), count: z.number().int() }))
      .meta({ description: 'Last 12 weeks, oldest first, weeks start Monday (UTC)' }),
    generatedAt: z.iso.datetime(),
  })
  .meta({ id: 'AdminOverview' });

registry.registerPath({
  method: 'get',
  path: '/admin/overview',
  tags,
  security,
  summary: 'App-wide numbers for the admin dashboard',
  responses: { 200: jsonResponse('Overview', overviewSchema), ...authErrors },
});

registry.registerPath({
  method: 'get',
  path: '/admin/users',
  tags,
  security,
  summary: 'List users',
  description: 'Newest first. Filter by role or status, search by name or email.',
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
  responses: { 200: jsonResponse('The user', adminUserSchema), ...authErrors, 404: errorResponse('User not found') },
});

registry.registerPath({
  method: 'patch',
  path: '/admin/users/{id}/role',
  tags,
  security,
  summary: "Change a user's role",
  description:
    "You can't remove your own admin role, there must always be at least one active admin, and a disabled account can't be made admin.",
  request: { params: userIdParamsSchema, body: { content: { 'application/json': { schema: updateRoleSchema } } } },
  responses: {
    200: jsonResponse('Updated user', adminUserSchema),
    400: errorResponse('Tried to demote yourself'),
    ...authErrors,
    404: errorResponse('User not found'),
    409: errorResponse('Would remove the last admin, or the account is disabled'),
    422: errorResponse('Validation failed'),
  },
});

registry.registerPath({
  method: 'patch',
  path: '/admin/users/{id}/status',
  tags,
  security,
  summary: 'Disable or enable a user',
  description:
    'A disabled user keeps their data but cannot sign in, and their existing tokens stop working at once. Admins must be demoted first.',
  request: { params: userIdParamsSchema, body: { content: { 'application/json': { schema: updateStatusSchema } } } },
  responses: {
    200: jsonResponse('Updated user', adminUserSchema),
    400: errorResponse('Tried to disable yourself'),
    ...authErrors,
    404: errorResponse('User not found'),
    409: errorResponse('The user is an admin'),
    422: errorResponse('Validation failed'),
  },
});

registry.registerPath({
  method: 'delete',
  path: '/admin/users/{id}',
  tags,
  security,
  summary: 'Delete a user',
  description: 'Permanently deletes the user and all their data. Prefer disabling.',
  request: { params: userIdParamsSchema },
  responses: {
    204: { description: 'Deleted' },
    400: errorResponse('Tried to delete yourself'),
    ...authErrors,
    404: errorResponse('User not found'),
    409: errorResponse('Would remove the last admin'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/admin/audit-log',
  tags,
  security,
  summary: 'List admin actions',
  description: 'Newest first: role changes, disables/enables and deletions.',
  request: { query: listAuditQuerySchema },
  responses: {
    200: jsonResponse('A page of audit entries', paginatedSchema(auditEntrySchema, 'AuditEntryPage')),
    ...authErrors,
    422: errorResponse('Invalid query'),
  },
});
