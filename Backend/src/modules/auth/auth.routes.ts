import { Router, type RequestHandler } from 'express';
import { validateBody } from '../../middlewares/validate.js';
import { authRateLimiter } from '../../middlewares/rateLimiters.js';
import type { AuthController } from './auth.controller.js';
import { loginSchema, registerSchema } from './auth.schemas.js';

export function createAuthRouter(controller: AuthController, requireAuth: RequestHandler): Router {
  const router = Router();

  router.post('/register', authRateLimiter, validateBody(registerSchema), controller.register);
  router.post('/login', authRateLimiter, validateBody(loginSchema), controller.login);
  router.get('/me', requireAuth, controller.me);
  router.post('/logout', requireAuth, controller.logout);

  return router;
}
