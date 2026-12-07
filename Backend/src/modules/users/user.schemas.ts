import { z } from 'zod';
import { USER_ROLES } from './user.types.js';

/** Public user as returned by the API (mirrors PublicUser in user.types.ts). */
export const publicUserSchema = z
  .object({
    id: z.uuid().meta({ example: '3f1c2b9e-8f4d-4a8e-9d3a-2b7c1e5f6a90' }),
    name: z.string().meta({ example: 'Jane Doe' }),
    email: z.email().meta({ example: 'jane@example.com' }),
    role: z.enum(USER_ROLES).meta({ example: 'user' }),
    createdAt: z.iso.datetime().meta({ example: '2026-12-06T10:30:00.000Z' }),
  })
  .meta({ id: 'User' });

/** User as admins see it (mirrors AdminUser in user.types.ts). */
export const adminUserSchema = publicUserSchema
  .extend({
    disabledAt: z.iso.datetime().nullable().meta({ description: 'Set while the account is disabled' }),
  })
  .meta({ id: 'AdminUser' });
