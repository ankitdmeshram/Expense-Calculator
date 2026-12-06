import { bearerAuth, errorResponse, jsonResponse, registry } from '../../docs/registry.js';
import { paginatedSchema } from '../../shared/validation/pagination.js';
import { createExpenseSchema, listExpensesQuerySchema, publicExpenseSchema } from './expense.schemas.js';

const tags = ['Expenses'];
const security = [{ [bearerAuth.name]: [] }];

registry.registerPath({
  method: 'get',
  path: '/expenses',
  tags,
  security,
  summary: 'List my expenses',
  description: 'Newest date first. Only the signed-in user’s expenses.',
  request: { query: listExpensesQuerySchema },
  responses: {
    200: jsonResponse('A page of expenses', paginatedSchema(publicExpenseSchema, 'ExpensePage')),
    401: errorResponse('Missing, invalid or expired token'),
    422: errorResponse('Invalid query'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/expenses',
  tags,
  security,
  summary: 'Add an expense',
  request: { body: { content: { 'application/json': { schema: createExpenseSchema } } } },
  responses: {
    201: jsonResponse('Created expense', publicExpenseSchema),
    401: errorResponse('Missing, invalid or expired token'),
    422: errorResponse('Validation failed'),
  },
});
