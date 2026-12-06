import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import type { Container } from './container.js';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler.js';
import { createDocsRouter } from './docs/docs.router.js';
import { createApiRouter } from './routes/index.js';

/** Builds the Express app without starting it — so tests can use it directly. */
export function createApp(container: Container): Express {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(cors({ origin: env.CORS_ORIGIN }));
  app.use(express.json({ limit: '100kb' }));
  app.use(pinoHttp({ logger, autoLogging: { ignore: (req) => req.url === '/api/health' } }));

  if (env.swaggerEnabled) {
    app.use('/api/docs', createDocsRouter());
  }
  app.use('/api', createApiRouter(container));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
