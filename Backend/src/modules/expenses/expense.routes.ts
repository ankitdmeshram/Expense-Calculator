import { Router, type RequestHandler } from 'express';
import { validateBody } from '../../middlewares/validate.js';
import type { ExpenseController } from './expense.controller.js';
import { expenseBodySchema } from './expense.schemas.js';

/** /api/expenses: always the signed-in user's own expenses. */
export function createExpenseRouter(controller: ExpenseController, requireAuth: RequestHandler): Router {
  const router = Router();
  router.use(requireAuth);

  router.get('/', controller.list);
  router.post('/', validateBody(expenseBodySchema), controller.create);
  router.put('/:id', validateBody(expenseBodySchema), controller.update);
  router.delete('/:id', controller.delete);

  return router;
}
