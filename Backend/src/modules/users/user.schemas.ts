import { z } from 'zod';

/** Public user as returned by the API (mirrors PublicUser in user.types.ts). */
export const publicUserSchema = z
  .object({
    id: z.uuid().meta({ example: '3f1c2b9e-8f4d-4a8e-9d3a-2b7c1e5f6a90' }),
    name: z.string().meta({ example: 'Jane Doe' }),
    email: z.email().meta({ example: 'jane@example.com' }),
  })
  .meta({ id: 'User' });
