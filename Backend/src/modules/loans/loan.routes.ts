import { Router, type RequestHandler } from 'express';
import { validateBody } from '../../middlewares/validate.js';
import type { LoanController } from './loan.controller.js';
import { loanBodySchema, loanMovementBodySchema, loanPayBodySchema } from './loan.schemas.js';

/** /api/loans: the signed-in user's loans and their EMIs. */
export function createLoanRouter(controller: LoanController, requireAuth: RequestHandler): Router {
  const router = Router();
  router.use(requireAuth);

  router.get('/', controller.list);
  router.post('/', validateBody(loanBodySchema), controller.create);
  router.put('/:id', validateBody(loanBodySchema), controller.update);
  router.delete('/:id', controller.delete);
  router.post('/:id/pay', validateBody(loanPayBodySchema), controller.pay);
  router.post('/:id/undo', controller.undo);
  router.get('/:id/movements', controller.movements);
  router.post('/:id/withdraw', validateBody(loanMovementBodySchema), controller.withdraw);
  router.post('/:id/repay', validateBody(loanMovementBodySchema), controller.repay);
  router.delete('/:id/movements/:movementId', controller.deleteMovement);

  return router;
}
