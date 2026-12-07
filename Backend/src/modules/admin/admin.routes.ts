import { Router, type RequestHandler } from 'express';
import { adminRateLimiter } from '../../middlewares/rateLimiters.js';
import { validateBody } from '../../middlewares/validate.js';
import type { AdminController } from './admin.controller.js';
import { updateRoleSchema, updateStatusSchema } from './admin.schemas.js';

/** Everything under /api/admin requires a signed-in admin. */
export function createAdminRouter(
  controller: AdminController,
  requireAuth: RequestHandler,
  requireAdmin: RequestHandler,
): Router {
  const router = Router();
  router.use(adminRateLimiter, requireAuth, requireAdmin);

  router.get('/overview', controller.overview);
  router.get('/users', controller.listUsers);
  router.get('/users/:id', controller.getUser);
  router.patch('/users/:id/role', validateBody(updateRoleSchema), controller.updateRole);
  router.patch('/users/:id/status', validateBody(updateStatusSchema), controller.updateStatus);
  router.delete('/users/:id', controller.deleteUser);
  router.get('/audit-log', controller.listAudit);

  return router;
}
