import { Router, type RequestHandler } from 'express';
import { validateBody } from '../../middlewares/validate.js';
import type { CategoryController } from './category.controller.js';
import { categoryBodySchema } from './category.schemas.js';

/** /api/categories: the built-in categories plus the signed-in user's own. */
export function createCategoryRouter(controller: CategoryController, requireAuth: RequestHandler): Router {
  const router = Router();
  router.use(requireAuth);

  router.get('/', controller.list);
  router.post('/', validateBody(categoryBodySchema), controller.create);
  router.put('/:id', validateBody(categoryBodySchema), controller.update);
  router.delete('/:id', controller.delete);

  return router;
}
