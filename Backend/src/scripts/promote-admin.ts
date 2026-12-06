/**
 * Makes an existing user an admin (the first admin can't be created through the API).
 *   npm run admin:promote -- you@example.com
 */
import { logger } from '../config/logger.js';
import { db } from '../db/knex.js';
import { KnexUserRepository } from '../modules/users/user.repository.js';

async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email) throw new Error('Usage: npm run admin:promote -- <email>');

  const users = new KnexUserRepository(db);
  const user = await users.findByEmail(email);
  if (!user) throw new Error(`No user with email ${email}. Register first.`);
  if (user.role === 'admin') return logger.info(`${email} is already an admin`);

  await users.updateRole(user.id, 'admin');
  logger.info(`${email} is now an admin`);
}

main()
  .catch((err: unknown) => {
    logger.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => db.destroy());
