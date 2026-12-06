import { env } from './config/env.js';
import { prisma } from './db/prisma.js';
import { authenticate } from './middlewares/authenticate.js';
import { AuthController } from './modules/auth/auth.controller.js';
import { AuthService } from './modules/auth/auth.service.js';
import { BcryptPasswordService } from './modules/auth/password.service.js';
import { JwtTokenService } from './modules/auth/token.service.js';
import { PrismaUserRepository } from './modules/users/user.repository.js';

/**
 * Composition root: the ONLY place where concrete classes are created and wired.
 * Swap an implementation here (e.g. a fake repository in tests) without touching the classes.
 */
export function createContainer() {
  // Infrastructure
  const db = prisma;
  const tokenService = new JwtTokenService(env.JWT_SECRET, env.JWT_EXPIRES_IN);
  const passwordService = new BcryptPasswordService();

  // Repositories
  const userRepository = new PrismaUserRepository(db);

  // Services
  const authService = new AuthService(userRepository, passwordService, tokenService);

  // HTTP
  const requireAuth = authenticate(tokenService);
  const authController = new AuthController(authService);

  return { db, requireAuth, authController };
}

export type Container = ReturnType<typeof createContainer>;
