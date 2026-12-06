import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { createApp } from './app.js';
import { createContainer } from './container.js';

async function main() {
  const container = createContainer();
  await container.db.raw('SELECT 1'); // fail fast if the database is unreachable

  const app = createApp(container);
  const server = app.listen(env.PORT, () => {
    logger.info(`🚀 API listening on http://localhost:${env.PORT}/api`);
  });

  // Graceful shutdown: stop accepting requests, finish in-flight ones, close the DB.
  const shutdown = (signal: string) => {
    logger.info(`${signal} received, shutting down`);
    server.close(async () => {
      await container.db.destroy();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((err: unknown) => {
  logger.fatal({ err }, 'Failed to start server');
  process.exit(1);
});
