import { extname } from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Knex } from 'knex';
import { env } from '../config/env.js';

const thisFile = fileURLToPath(import.meta.url);

/**
 * Knex config shared by the app and the migration runner.
 * Migrations are .ts when run with tsx (dev) and .js after `npm run build`.
 */
export function createKnexConfig(): Knex.Config {
  return {
    client: 'mysql2',
    connection: {
      host: env.DB_HOST,
      port: env.DB_PORT,
      user: env.DB_USER,
      password: env.DB_PASSWORD,
      database: env.DB_NAME,
      charset: 'utf8mb4',
      timezone: 'Z', // store and read DATETIMEs as UTC
      ssl: env.DB_SSL
        ? { rejectUnauthorized: true, ...(env.DB_SSL_CA ? { ca: readFileSync(env.DB_SSL_CA, 'utf8') } : {}) }
        : undefined,
    },
    pool: { min: 0, max: env.DB_POOL_SIZE },
    migrations: {
      directory: fileURLToPath(new URL('./migrations', import.meta.url)),
      tableName: 'knex_migrations',
      loadExtensions: [extname(thisFile)],
    },
  };
}
