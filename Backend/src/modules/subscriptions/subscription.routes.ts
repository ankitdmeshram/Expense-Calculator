import { Router, type RequestHandler } from 'express';
import { validateBody } from '../../middlewares/validate.js';
import type { SubscriptionController } from './subscription.controller.js';
import { payBodySchema, statusBodySchema, subscriptionBodySchema } from './subscription.schemas.js';

/** /api/subscriptions: the signed-in user's subscriptions and their bills. */
export function createSubscriptionRouter(controller: SubscriptionController, requireAuth: RequestHandler): Router {
  const router = Router();
  router.use(requireAuth);

  router.get('/', controller.list);
  router.post('/', validateBody(subscriptionBodySchema), controller.create);
  router.put('/:id', validateBody(subscriptionBodySchema), controller.update);
  router.patch('/:id/status', validateBody(statusBodySchema), controller.setStatus);
  router.delete('/:id', controller.delete);
  router.post('/:id/pay', validateBody(payBodySchema), controller.pay);
  router.post('/:id/skip', controller.skip);
  router.post('/:id/undo', controller.undo);

  return router;
}
