import { z } from 'zod';
import { bearerAuth, errorResponse, jsonResponse, registry } from '../../docs/registry.js';
import {
  accountBodySchema,
  accountCreateBodySchema,
  accountIdParamsSchema,
  balanceEntrySchema,
  balanceParamsSchema,
  balancesBodySchema,
  netWorthQuerySchema,
  netWorthSchema,
  publicAccountSchema,
} from './account.schemas.js';

const tags = ['Accounts'];
const security = [{ [bearerAuth.name]: [] }];
const json = <T extends z.ZodType>(schema: T) => ({ content: { 'application/json': { schema } } });
const params = accountIdParamsSchema;
const common = {
  401: errorResponse('Missing, invalid or expired token'),
  404: errorResponse('Account not found'),
};

registry.registerPath({
  method: 'get',
  path: '/accounts',
  tags,
  security,
  summary: 'List my accounts',
  description:
    'Every account with its latest balance and the one before. Open accounts first (assets, then liabilities), ' +
    'archived ones last. Not paginated.',
  responses: { 200: jsonResponse('All your accounts', z.array(publicAccountSchema)), 401: common[401] },
});

registry.registerPath({
  method: 'post',
  path: '/accounts',
  tags,
  security,
  summary: 'Add an account',
  description: 'With its balance on `balanceDate`. Liabilities (credit cards, money borrowed): what is owed.',
  request: { body: json(accountCreateBodySchema) },
  responses: {
    201: jsonResponse('Created', publicAccountSchema),
    401: common[401],
    409: errorResponse('Name already used, or too many accounts'),
    422: errorResponse('Validation failed'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/accounts/net-worth',
  tags,
  security,
  summary: 'My net worth',
  description:
    'Assets − liabilities today, loans being repaid included, and at the end of each of the last `months` ' +
    'months (from the first balance entered). Past loan amounts follow their schedule.',
  request: { query: netWorthQuerySchema },
  responses: { 200: jsonResponse('Net worth', netWorthSchema), 401: common[401] },
});

registry.registerPath({
  method: 'post',
  path: '/accounts/balances',
  tags,
  security,
  summary: 'Enter balances',
  description: 'Balances of several accounts on one day; one already entered that day is replaced.',
  request: { body: json(balancesBodySchema) },
  responses: {
    200: jsonResponse('Every account, updated', z.array(publicAccountSchema)),
    401: common[401],
    422: errorResponse('Validation failed (e.g. an archived or unknown account)'),
  },
});

registry.registerPath({
  method: 'put',
  path: '/accounts/{id}',
  tags,
  security,
  summary: 'Update an account',
  description: 'Replaces every field. Balances are entered with POST /accounts/balances.',
  request: { params, body: json(accountBodySchema) },
  responses: {
    200: jsonResponse('Updated', publicAccountSchema),
    ...common,
    409: errorResponse('Name already used'),
    422: errorResponse('Validation failed'),
  },
});

registry.registerPath({
  method: 'delete',
  path: '/accounts/{id}',
  tags,
  security,
  summary: 'Delete an account',
  description: 'And every balance entered for it. To keep its history, archive it instead.',
  request: { params },
  responses: { 204: { description: 'Deleted' }, ...common },
});

registry.registerPath({
  method: 'post',
  path: '/accounts/{id}/archive',
  tags,
  security,
  summary: 'Archive an account',
  description: 'For a closed account: it keeps its history and stops counting in net worth from today.',
  request: { params },
  responses: { 200: jsonResponse('Archived', publicAccountSchema), ...common },
});

registry.registerPath({
  method: 'post',
  path: '/accounts/{id}/restore',
  tags,
  security,
  summary: 'Restore an archived account',
  request: { params },
  responses: { 200: jsonResponse('Restored', publicAccountSchema), ...common },
});

registry.registerPath({
  method: 'get',
  path: '/accounts/{id}/balances',
  tags,
  security,
  summary: 'Balance history of an account',
  description: 'Every balance entered, newest first.',
  request: { params },
  responses: { 200: jsonResponse('Its balances', z.array(balanceEntrySchema)), ...common },
});

registry.registerPath({
  method: 'delete',
  path: '/accounts/{id}/balances/{date}',
  tags,
  security,
  summary: 'Delete a balance',
  description: 'An account keeps at least one balance.',
  request: { params: balanceParamsSchema },
  responses: {
    200: jsonResponse('The account, updated', publicAccountSchema),
    ...common,
    409: errorResponse('Its only balance'),
  },
});
