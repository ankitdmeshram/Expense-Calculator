import { z } from 'zod';
import { bearerAuth, errorResponse, jsonResponse, registry } from '../../docs/registry.js';
import { paginatedSchema } from '../../shared/validation/pagination.js';
import {
  incomeBodySchema,
  incomeIdParamsSchema,
  incomeSummaryQuerySchema,
  incomeSummarySchema,
  listIncomesQuerySchema,
  publicIncomeSchema,
} from './income.schemas.js';

const tags = ['Income'];
const security = [{ [bearerAuth.name]: [] }];
const json = <T extends z.ZodType>(schema: T) => ({ content: { 'application/json': { schema } } });
const params = incomeIdParamsSchema;
const common = {
  401: errorResponse('Missing, invalid or expired token'),
  404: errorResponse('Income not found'),
};

registry.registerPath({
  method: 'get',
  path: '/incomes',
  tags,
  security,
  summary: 'List my income',
  description: 'Newest first. Filter by source, account and dates.',
  request: { query: listIncomesQuerySchema },
  responses: {
    200: jsonResponse('A page of income', paginatedSchema(publicIncomeSchema, 'IncomePage')),
    401: common[401],
  },
});

registry.registerPath({
  method: 'get',
  path: '/incomes/summary',
  tags,
  security,
  summary: 'Income over a period',
  description: 'The total, by source, and the same number of days before `from` to compare.',
  request: { query: incomeSummaryQuerySchema },
  responses: {
    200: jsonResponse('The summary', incomeSummarySchema),
    401: common[401],
    422: errorResponse('Validation failed'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/incomes',
  tags,
  security,
  summary: 'Add income',
  description: 'With an account, its live balance goes up (on a credit card: what is owed goes down).',
  request: { body: json(incomeBodySchema) },
  responses: {
    201: jsonResponse('Created', publicIncomeSchema),
    401: common[401],
    422: errorResponse('Validation failed'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/incomes/{id}',
  tags,
  security,
  summary: 'Get income',
  request: { params },
  responses: { 200: jsonResponse('The income', publicIncomeSchema), ...common },
});

registry.registerPath({
  method: 'put',
  path: '/incomes/{id}',
  tags,
  security,
  summary: 'Update income',
  request: { params, body: json(incomeBodySchema) },
  responses: { 200: jsonResponse('Updated', publicIncomeSchema), ...common, 422: errorResponse('Validation failed') },
});

registry.registerPath({
  method: 'delete',
  path: '/incomes/{id}',
  tags,
  security,
  summary: 'Delete income',
  request: { params },
  responses: { 204: { description: 'Deleted' }, ...common },
});
