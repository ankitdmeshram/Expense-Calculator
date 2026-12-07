import { Router, type RequestHandler } from 'express';
import { validateBody } from '../../middlewares/validate.js';
import type { TransferController } from './transfer.controller.js';
import { transferBodySchema } from './transfer.schemas.js';

/** /api/transfers: money moved between the signed-in user's accounts. */
export function createTransferRouter(controller: TransferController, requireAuth: RequestHandler): Router {
  const router = Router();
  router.use(requireAuth);

  router.get('/', controller.list);
  router.post('/', validateBody(transferBodySchema), controller.create);
  router.get('/:id', controller.find);
  router.put('/:id', validateBody(transferBodySchema), controller.update);
  router.delete('/:id', controller.delete);

  return router;
}
