import { Router } from 'express';
import type { Db } from '../../db/prisma.js';

export function createHealthRouter(db: Db): Router {
  const router = Router();

  router.get('/', async (_req, res) => {
    let database: 'up' | 'down' = 'up';
    try {
      await db.$queryRaw`SELECT 1`;
    } catch {
      database = 'down';
    }
    res.status(database === 'up' ? 200 : 503).json({ status: database === 'up' ? 'ok' : 'degraded', database });
  });

  return router;
}
