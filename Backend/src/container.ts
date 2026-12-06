import { env } from './config/env.js';
import { db as knexDb } from './db/knex.js';
import { authenticate } from './middlewares/authenticate.js';
import { requireRole } from './middlewares/requireRole.js';
import { AdminController } from './modules/admin/admin.controller.js';
import { AuthController } from './modules/auth/auth.controller.js';
import { AuthService } from './modules/auth/auth.service.js';
import { ScryptPasswordService } from './modules/auth/password.service.js';
import { JwtTokenService } from './modules/auth/token.service.js';
import { KnexUserRepository } from './modules/users/user.repository.js';
import { UserService } from './modules/users/user.service.js';

/**
 * Composition root: the ONLY place where concrete classes are created and wired.
 * Swap an implementation here (e.g. a fake repository in tests) without touching the classes.
 */
export function createContainer() {
  // Infrastructure
  const db = knexDb;
  const tokenService = new JwtTokenService(env.JWT_SECRET, env.JWT_EXPIRES_IN);
  const passwordService = new ScryptPasswordService();

  // Repositories
  const userRepository = new KnexUserRepository(db);

  // Services
  const authService = new AuthService(userRepository, passwordService, tokenService);
  const userService = new UserService(userRepository);

  // HTTP
  const requireAuth = authenticate(tokenService);
  const requireAdmin = requireRole(userRepository, 'admin');
  const authController = new AuthController(authService);
  const adminController = new AdminController(userService);

  return { db, requireAuth, requireAdmin, authController, adminController };
}

export type Container = ReturnType<typeof createContainer>;
