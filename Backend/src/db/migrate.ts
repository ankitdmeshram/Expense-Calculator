/**
 * Migration runner. Uses the same validated env and config as the app.
 *   npm run db:migrate           apply pending migrations
 *   npm run db:rollback          undo the last batch
 *   npm run db:status            list applied / pending
 *   npm run db:make -- <name>    create src/db/migrations/<timestamp>_<name>.ts
 */
import knex from 'knex';
import { logger } from '../config/logger.js';
import { createKnexConfig } from './knexConfig.js';

const [command = 'latest', name] = process.argv.slice(2);
const db = knex(createKnexConfig());

async function run() {
  switch (command) {
    case 'latest': {
      const [batch, files] = (await db.migrate.latest()) as [number, string[]];
      logger.info(files.length ? `Batch ${batch} applied: ${files.join(', ')}` : 'Already up to date');
      break;
    }
    case 'rollback': {
      const [batch, files] = (await db.migrate.rollback()) as [number, string[]];
      logger.info(files.length ? `Batch ${batch} rolled back: ${files.join(', ')}` : 'Nothing to roll back');
      break;
    }
    case 'status': {
      const [done, pending] = (await db.migrate.list()) as [{ name: string }[], { file: string }[]];
      logger.info(`Applied (${done.length}): ${done.map((m) => m.name).join(', ') || '—'}`);
      logger.info(`Pending (${pending.length}): ${pending.map((m) => m.file).join(', ') || '—'}`);
      break;
    }
    case 'make': {
      if (!name) throw new Error('Usage: npm run db:make -- <migration_name>');
      logger.info(`Created ${await db.migrate.make(name, { extension: 'ts' })}`);
      break;
    }
    default:
      throw new Error(`Unknown command "${command}". Use latest | rollback | status | make.`);
  }
}

run()
  .catch((err: unknown) => {
    logger.error({ err }, 'Migration command failed');
    process.exitCode = 1;
  })
  .finally(() => db.destroy());
