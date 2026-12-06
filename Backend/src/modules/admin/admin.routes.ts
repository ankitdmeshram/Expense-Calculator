import { Router, type RequestHandler } from 'express';
import { validateBody } from '../../middlewares/validate.js';
import type { AdminController } from './admin.controller.js';
import { updateRoleSchema } from './admin.schemas.js';

/** Everything under /api/admin requires a signed-in admin. */
export function createAdminRouter(
  controller: AdminController,
  requireAuth: RequestHandler,
  requireAdmin: RequestHandler,
): Router {
  const router = Router();
  router.use(requireAuth, requireAdmin);

  router.get('/users', controller.listUsers);
  router.get('/users/:id', controller.getUser);
  router.patch('/users/:id/role', validateBody(updateRoleSchema), controller.updateRole);
  router.delete('/users/:id', controller.deleteUser);

  return router;
}
