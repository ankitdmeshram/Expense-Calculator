import { OpenAPIRegistry } from '@asteasolutions/zod-to-openapi';
import { z } from 'zod';

/** One registry for the whole API. Each module adds its paths in its own `*.docs.ts`. */
export const registry = new OpenAPIRegistry();

export const bearerAuth = registry.registerComponent('securitySchemes', 'bearerAuth', {
  type: 'http',
  scheme: 'bearer',
  bearerFormat: 'JWT',
  description: 'Paste the `token` from /auth/login or /auth/register.',
});

/** Shape of every error response (see middlewares/errorHandler.ts). */
export const errorResponseSchema = z
  .object({
    message: z.string().meta({ example: 'Invalid email or password' }),
    code: z.string().meta({ example: 'UNAUTHORIZED' }),
    details: z
      .record(z.string(), z.array(z.string()))
      .optional()
      .meta({ description: 'Field errors, only for VALIDATION_ERROR', example: { email: ['Enter a valid email'] } }),
  })
  .meta({ id: 'ErrorResponse' });

/** Builds an OpenAPI `responses` entry for an error. */
export const errorResponse = (description: string) => ({
  description,
  content: { 'application/json': { schema: errorResponseSchema } },
});

/** Builds an OpenAPI JSON `responses` entry. */
export const jsonResponse = (description: string, schema: z.ZodType) => ({
  description,
  content: { 'application/json': { schema } },
});
