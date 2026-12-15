import { Router } from 'express';
import type { Container } from '../container.js';
import { createAccountRouter } from '../modules/accounts/account.routes.js';
import { createAdminRouter } from '../modules/admin/admin.routes.js';
import { createAnalyticsRouter } from '../modules/analytics/analytics.routes.js';
import { createAuthRouter } from '../modules/auth/auth.routes.js';
import { createBillRouter } from '../modules/bills/bill.routes.js';
import { createCategoryRouter } from '../modules/categories/category.routes.js';
import { createExpenseRouter } from '../modules/expenses/expense.routes.js';
import { createHealthRouter } from '../modules/health/health.routes.js';
import { createIncomeRouter } from '../modules/incomes/income.routes.js';
import { createLoanRouter } from '../modules/loans/loan.routes.js';
import { createTransferRouter } from '../modules/transfers/transfer.routes.js';
import { createSubscriptionRouter } from '../modules/subscriptions/subscription.routes.js';

/** Mounts every module's router under /api. Add new modules here. */
export function createApiRouter(c: Container): Router {
  const api = Router();

  api.use('/health', createHealthRouter(c.db));
  api.use('/auth', createAuthRouter(c.authController, c.requireAuth));
  api.use('/expenses', createExpenseRouter(c.expenseController, c.requireAuth));
  api.use('/categories', createCategoryRouter(c.categoryController, c.requireAuth));
  api.use('/analytics', createAnalyticsRouter(c.analyticsController, c.requireAuth));
  api.use('/subscriptions', createSubscriptionRouter(c.subscriptionController, c.requireAuth));
  api.use('/bills', createBillRouter(c.billController, c.requireAuth));
  api.use('/loans', createLoanRouter(c.loanController, c.requireAuth));
  api.use('/accounts', createAccountRouter(c.accountController, c.requireAuth));
  api.use('/transfers', createTransferRouter(c.transferController, c.requireAuth));
  api.use('/incomes', createIncomeRouter(c.incomeController, c.requireAuth));
  api.use('/admin', createAdminRouter(c.adminController, c.requireAuth, c.requireAdmin));

  return api;
}
