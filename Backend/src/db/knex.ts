import knex, { type Knex } from 'knex';
import { createKnexConfig } from './knexConfig.js';

/** Single shared Knex instance (connection pool) for the whole process. */
export const db: Knex = knex(createKnexConfig());
export type Db = Knex;
