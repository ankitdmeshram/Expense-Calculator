import { Router, type RequestHandler } from 'express';
import { validateBody } from '../../middlewares/validate.js';
import type { ExpenseController } from './expense.controller.js';
import { createExpenseSchema } from './expense.schemas.js';

/** /api/expenses: always the signed-in user's own expenses. */
export function createExpenseRouter(controller: ExpenseController, requireAuth: RequestHandler): Router {
  const router = Router();
  router.use(requireAuth);

  router.get('/', controller.list);
  router.post('/', validateBody(createExpenseSchema), controller.create);

  return router;
}
