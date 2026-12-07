import { Router, type RequestHandler } from 'express';
import { validateBody } from '../../middlewares/validate.js';
import type { AccountController } from './account.controller.js';
import { accountBodySchema, accountCreateBodySchema, balancesBodySchema } from './account.schemas.js';

/** /api/accounts: the signed-in user's accounts, their balances, and net worth. */
export function createAccountRouter(controller: AccountController, requireAuth: RequestHandler): Router {
  const router = Router();
  router.use(requireAuth);

  router.get('/', controller.list);
  router.post('/', validateBody(accountCreateBodySchema), controller.create);
  router.get('/net-worth', controller.netWorth);
  router.get('/expected', controller.expected);
  router.post('/balances', validateBody(balancesBodySchema), controller.saveBalances);
  router.put('/:id', validateBody(accountBodySchema), controller.update);
  router.delete('/:id', controller.delete);
  router.post('/:id/archive', controller.archive);
  router.post('/:id/restore', controller.restore);
  router.get('/:id/balances', controller.balances);
  router.get('/:id/activity', controller.activity);
  router.delete('/:id/balances/:date', controller.deleteBalance);

  return router;
}
