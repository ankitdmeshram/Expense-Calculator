import { Router, type RequestHandler } from 'express';
import { validateBody } from '../../middlewares/validate.js';
import type { IncomeController } from './income.controller.js';
import { incomeBodySchema } from './income.schemas.js';

/** /api/incomes: the signed-in user's income. */
export function createIncomeRouter(controller: IncomeController, requireAuth: RequestHandler): Router {
  const router = Router();
  router.use(requireAuth);

  router.get('/', controller.list);
  router.get('/summary', controller.summary);
  router.post('/', validateBody(incomeBodySchema), controller.create);
  router.get('/:id', controller.find);
  router.put('/:id', validateBody(incomeBodySchema), controller.update);
  router.delete('/:id', controller.delete);

  return router;
}
