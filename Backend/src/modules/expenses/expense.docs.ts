import { bearerAuth, errorResponse, jsonResponse, registry } from '../../docs/registry.js';
import { paginatedSchema } from '../../shared/validation/pagination.js';
import { expenseBodySchema, expenseIdParamsSchema, listExpensesQuerySchema, publicExpenseSchema } from './expense.schemas.js';

const tags = ['Expenses'];
const security = [{ [bearerAuth.name]: [] }];

registry.registerPath({
  method: 'get',
  path: '/expenses',
  tags,
  security,
  summary: 'List my expenses',
  description: 'Newest date first. Only the signed-in user’s expenses. Filter by category, a date range (`from`, `to`, both included) and conditions (`where`, `match`).',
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
  request: { body: { content: { 'application/json': { schema: expenseBodySchema } } } },
  responses: {
    201: jsonResponse('Created expense', publicExpenseSchema),
    401: errorResponse('Missing, invalid or expired token'),
    422: errorResponse('Validation failed'),
  },
});

registry.registerPath({
  method: 'put',
  path: '/expenses/{id}',
  tags,
  security,
  summary: 'Update an expense',
  description: 'Replaces every field. Only your own expenses.',
  request: {
    params: expenseIdParamsSchema,
    body: { content: { 'application/json': { schema: expenseBodySchema } } },
  },
  responses: {
    200: jsonResponse('Updated expense', publicExpenseSchema),
    401: errorResponse('Missing, invalid or expired token'),
    404: errorResponse('Expense not found'),
    422: errorResponse('Validation failed'),
  },
});

registry.registerPath({
  method: 'delete',
  path: '/expenses/{id}',
  tags,
  security,
  summary: 'Delete an expense',
  description: 'Only your own expenses.',
  request: { params: expenseIdParamsSchema },
  responses: {
    204: { description: 'Deleted' },
    401: errorResponse('Missing, invalid or expired token'),
    404: errorResponse('Expense not found'),
    422: errorResponse('Invalid id'),
  },
});
