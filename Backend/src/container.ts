import { env } from './config/env.js';
import { db as knexDb } from './db/knex.js';
import { authenticate } from './middlewares/authenticate.js';
import { requireRole } from './middlewares/requireRole.js';
import { AccountController } from './modules/accounts/account.controller.js';
import { KnexAccountRepository } from './modules/accounts/account.repository.js';
import { AccountService } from './modules/accounts/account.service.js';
import { AdminController } from './modules/admin/admin.controller.js';
import { KnexAuditLog } from './modules/admin/audit.repository.js';
import { KnexAdminStatsRepository } from './modules/admin/stats.repository.js';
import { AdminStatsService } from './modules/admin/stats.service.js';
import { AnalyticsController } from './modules/analytics/analytics.controller.js';
import { KnexAnalyticsRepository } from './modules/analytics/analytics.repository.js';
import { AnalyticsService } from './modules/analytics/analytics.service.js';
import { AuthController } from './modules/auth/auth.controller.js';
import { BillController } from './modules/bills/bill.controller.js';
import { KnexBillRepository } from './modules/bills/bill.repository.js';
import { BillService } from './modules/bills/bill.service.js';
import { CategoryController } from './modules/categories/category.controller.js';
import { KnexCategoryRepository } from './modules/categories/category.repository.js';
import { CategoryService } from './modules/categories/category.service.js';
import { ExpenseController } from './modules/expenses/expense.controller.js';
import { KnexExpenseRepository } from './modules/expenses/expense.repository.js';
import { ExpenseService } from './modules/expenses/expense.service.js';
import { AuthService } from './modules/auth/auth.service.js';
import { IncomeController } from './modules/incomes/income.controller.js';
import { KnexIncomeRepository } from './modules/incomes/income.repository.js';
import { IncomeService } from './modules/incomes/income.service.js';
import { LoanController } from './modules/loans/loan.controller.js';
import { KnexLoanRepository } from './modules/loans/loan.repository.js';
import { LoanService } from './modules/loans/loan.service.js';
import { TransferController } from './modules/transfers/transfer.controller.js';
import { KnexTransferRepository } from './modules/transfers/transfer.repository.js';
import { TransferService } from './modules/transfers/transfer.service.js';
import { SubscriptionController } from './modules/subscriptions/subscription.controller.js';
import { KnexSubscriptionRepository } from './modules/subscriptions/subscription.repository.js';
import { SubscriptionService } from './modules/subscriptions/subscription.service.js';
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
  const analyticsRepository = new KnexAnalyticsRepository(db);
  const subscriptionRepository = new KnexSubscriptionRepository(db);
  const loanRepository = new KnexLoanRepository(db);
  const billRepository = new KnexBillRepository(db);
  const accountRepository = new KnexAccountRepository(db);
  const transferRepository = new KnexTransferRepository(db);
  const incomeRepository = new KnexIncomeRepository(db);
  const auditLog = new KnexAuditLog(db);
  const adminStatsRepository = new KnexAdminStatsRepository(db);

  // Services
  const authService = new AuthService(userRepository, passwordService, tokenService);
  const userService = new UserService(userRepository, auditLog);
  const expenseService = new ExpenseService(expenseRepository, categoryRepository, accountRepository);
  const categoryService = new CategoryService(categoryRepository);
  const analyticsService = new AnalyticsService(analyticsRepository);
  const subscriptionService = new SubscriptionService(
    subscriptionRepository,
    categoryRepository,
    expenseRepository,
    accountRepository,
  );
  const billService = new BillService(billRepository, categoryRepository, expenseRepository, accountRepository);
  const loanService = new LoanService(loanRepository, categoryRepository, expenseRepository, accountRepository);
  const accountService = new AccountService(accountRepository, loanRepository);
  const transferService = new TransferService(transferRepository, accountRepository);
  const incomeService = new IncomeService(incomeRepository, accountRepository);
  const adminStatsService = new AdminStatsService(adminStatsRepository);

  // HTTP
  const requireAuth = authenticate(tokenService, userRepository);
  const requireAdmin = requireRole('admin');
  const authController = new AuthController(authService);
  const adminController = new AdminController(userService, auditLog, adminStatsService);
  const expenseController = new ExpenseController(expenseService);
  const categoryController = new CategoryController(categoryService);
  const analyticsController = new AnalyticsController(analyticsService);
  const subscriptionController = new SubscriptionController(subscriptionService);
  const loanController = new LoanController(loanService);
  const billController = new BillController(billService);
  const accountController = new AccountController(accountService);
  const transferController = new TransferController(transferService);
  const incomeController = new IncomeController(incomeService);

  return {
    db,
    requireAuth,
    requireAdmin,
    authController,
    adminController,
    expenseController,
    categoryController,
    analyticsController,
    subscriptionController,
    loanController,
    billController,
    accountController,
    transferController,
    incomeController,
  };
}

export type Container = ReturnType<typeof createContainer>;
