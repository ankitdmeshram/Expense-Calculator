import { z } from 'zod';
import { bearerAuth, errorResponse, jsonResponse, registry } from '../../docs/registry.js';
import { paginatedSchema } from '../../shared/validation/pagination.js';
import {
  listTransfersQuerySchema,
  publicTransferSchema,
  transferBodySchema,
  transferIdParamsSchema,
} from './transfer.schemas.js';

const tags = ['Transfers'];
const security = [{ [bearerAuth.name]: [] }];
const json = <T extends z.ZodType>(schema: T) => ({ content: { 'application/json': { schema } } });
const params = transferIdParamsSchema;
const common = {
  401: errorResponse('Missing, invalid or expired token'),
  404: errorResponse('Transfer not found'),
};

registry.registerPath({
  method: 'get',
  path: '/transfers',
  tags,
  security,
  summary: 'List my transfers',
  description: 'Newest first. Filter by account (from or to it) and dates.',
  request: { query: listTransfersQuerySchema },
  responses: {
    200: jsonResponse('A page of transfers', paginatedSchema(publicTransferSchema, 'TransferPage')),
    401: common[401],
  },
});

registry.registerPath({
  method: 'post',
  path: '/transfers',
  tags,
  security,
  summary: 'Move money between my accounts',
  description:
    'Not spending: a card bill paid from the bank, cash withdrawn, money put in a deposit. The from-account goes ' +
    'down; the to-account goes up (a credit card or money borrowed: what is owed goes down).',
  request: { body: json(transferBodySchema) },
  responses: {
    201: jsonResponse('Created', publicTransferSchema),
    401: common[401],
    422: errorResponse('Validation failed'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/transfers/{id}',
  tags,
  security,
  summary: 'Get a transfer',
  request: { params },
  responses: { 200: jsonResponse('The transfer', publicTransferSchema), ...common },
});

registry.registerPath({
  method: 'put',
  path: '/transfers/{id}',
  tags,
  security,
  summary: 'Update a transfer',
  request: { params, body: json(transferBodySchema) },
  responses: { 200: jsonResponse('Updated', publicTransferSchema), ...common, 422: errorResponse('Validation failed') },
});

registry.registerPath({
  method: 'delete',
  path: '/transfers/{id}',
  tags,
  security,
  summary: 'Delete a transfer',
  request: { params },
  responses: { 204: { description: 'Deleted' }, ...common },
});
