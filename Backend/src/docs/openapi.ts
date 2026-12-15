import { OpenApiGeneratorV31 } from '@asteasolutions/zod-to-openapi';
import { registry } from './registry.js';

// Each module's docs register themselves on import. Add new modules here.
import '../modules/health/health.docs.js';
import '../modules/auth/auth.docs.js';
import '../modules/expenses/expense.docs.js';
import '../modules/categories/category.docs.js';
import '../modules/analytics/analytics.docs.js';
import '../modules/subscriptions/subscription.docs.js';
import '../modules/bills/bill.docs.js';
import '../modules/loans/loan.docs.js';
import '../modules/accounts/account.docs.js';
import '../modules/transfers/transfer.docs.js';
import '../modules/incomes/income.docs.js';
import '../modules/admin/admin.docs.js';

export function buildOpenApiDocument() {
  return new OpenApiGeneratorV31(registry.definitions).generateDocument({
    openapi: '3.1.0',
    info: {
      title: 'Expense Tracker API',
      version: '1.0.0',
      description: 'REST API for the Expense Tracker app. Errors always return `{ message, code, details? }`.',
    },
    servers: [{ url: '/api' }],
  });
}
