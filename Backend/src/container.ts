import { env } from './config/env.js';
import { db as knexDb } from './db/knex.js';
import { authenticate } from './middlewares/authenticate.js';
import { requireRole } from './middlewares/requireRole.js';
import { AdminController } from './modules/admin/admin.controller.js';
import { AuthController } from './modules/auth/auth.controller.js';
import { CategoryController } from './modules/categories/category.controller.js';
import { KnexCategoryRepository } from './modules/categories/category.repository.js';
import { CategoryService } from './modules/categories/category.service.js';
import { ExpenseController } from './modules/expenses/expense.controller.js';
import { KnexExpenseRepository } from './modules/expenses/expense.repository.js';
import { ExpenseService } from './modules/expenses/expense.service.js';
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
  const expenseRepository = new KnexExpenseRepository(db);
  const categoryRepository = new KnexCategoryRepository(db);

  // Services
  const authService = new AuthService(userRepository, passwordService, tokenService);
  const userService = new UserService(userRepository);
  const expenseService = new ExpenseService(expenseRepository, categoryRepository);
  const categoryService = new CategoryService(categoryRepository);

  // HTTP
  const requireAuth = authenticate(tokenService);
  const requireAdmin = requireRole(userRepository, 'admin');
  const authController = new AuthController(authService);
  const adminController = new AdminController(userService);
  const expenseController = new ExpenseController(expenseService);
  const categoryController = new CategoryController(categoryService);

  return { db, requireAuth, requireAdmin, authController, adminController, expenseController, categoryController };
}

export type Container = ReturnType<typeof createContainer>;
