import { z } from 'zod';
import { bearerAuth, errorResponse, jsonResponse, registry } from '../../docs/registry.js';
import { publicUserSchema } from '../users/user.schemas.js';
import { loginSchema, registerSchema } from './auth.schemas.js';

const authResultSchema = z
  .object({
    user: publicUserSchema,
    token: z.string().meta({ description: 'JWT. Send as `Authorization: Bearer <token>`.' }),
  })
  .meta({ id: 'AuthResult' });

const tags = ['Auth'];
const rateLimited = errorResponse('Too many attempts (20 per 15 minutes per IP)');

registry.registerPath({
  method: 'post',
  path: '/auth/register',
  tags,
  summary: 'Create an account',
  request: { body: { content: { 'application/json': { schema: registerSchema } } } },
  responses: {
    201: jsonResponse('Account created and signed in', authResultSchema),
    409: errorResponse('Email already registered'),
    422: errorResponse('Validation failed'),
    429: rateLimited,
  },
});

registry.registerPath({
  method: 'post',
  path: '/auth/login',
  tags,
  summary: 'Sign in',
  request: { body: { content: { 'application/json': { schema: loginSchema } } } },
  responses: {
    200: jsonResponse('Signed in', authResultSchema),
    401: errorResponse('Invalid email or password'),
    403: errorResponse('Account disabled by an admin'),
    422: errorResponse('Validation failed'),
    429: rateLimited,
  },
});

registry.registerPath({
  method: 'get',
  path: '/auth/me',
  tags,
  summary: 'Get the signed-in user',
  security: [{ [bearerAuth.name]: [] }],
  responses: {
    200: jsonResponse('Current user', publicUserSchema),
    401: errorResponse('Missing, invalid or expired token'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/auth/logout',
  tags,
  summary: 'Sign out',
  description: 'Tokens are stateless, so the client simply discards its token. Kept for future token revocation.',
  security: [{ [bearerAuth.name]: [] }],
  responses: {
    204: { description: 'Signed out' },
    401: errorResponse('Missing, invalid or expired token'),
  },
});
