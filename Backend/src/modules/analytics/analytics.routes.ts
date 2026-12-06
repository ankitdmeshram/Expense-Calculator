import { Router, type RequestHandler } from 'express';
import type { AnalyticsController } from './analytics.controller.js';

/** /api/analytics: read-only summaries of the signed-in user's expenses. */
export function createAnalyticsRouter(controller: AnalyticsController, requireAuth: RequestHandler): Router {
  const router = Router();
  router.use(requireAuth);

  router.get('/summary', controller.summary);

  return router;
}
