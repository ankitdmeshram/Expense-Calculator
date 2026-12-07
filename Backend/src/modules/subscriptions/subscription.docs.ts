import { z } from 'zod';
import { bearerAuth, errorResponse, jsonResponse, registry } from '../../docs/registry.js';
import { publicExpenseSchema } from '../expenses/expense.schemas.js';
import {
  payBodySchema,
  publicSubscriptionSchema,
  statusBodySchema,
  subscriptionBodySchema,
  subscriptionIdParamsSchema,
} from './subscription.schemas.js';

const tags = ['Subscriptions'];
const security = [{ [bearerAuth.name]: [] }];
const json = <T extends z.ZodType>(schema: T) => ({ content: { 'application/json': { schema } } });
const params = subscriptionIdParamsSchema;
const common = {
  401: errorResponse('Missing, invalid or expired token'),
  404: errorResponse('Subscription not found'),
};

registry.registerPath({
  method: 'get',
  path: '/subscriptions',
  tags,
  security,
  summary: 'List my subscriptions',
  description: 'Active first (soonest bill first), then paused, then cancelled. Not paginated.',
  responses: { 200: jsonResponse('All your subscriptions', z.array(publicSubscriptionSchema)), 401: common[401] },
});

registry.registerPath({
  method: 'post',
  path: '/subscriptions',
  tags,
  security,
  summary: 'Add a subscription',
  description: 'The next bill’s day of the month becomes its billing day.',
  request: { body: json(subscriptionBodySchema) },
  responses: {
    201: jsonResponse('Created', publicSubscriptionSchema),
    401: common[401],
    422: errorResponse('Validation failed'),
  },
});

registry.registerPath({
  method: 'put',
  path: '/subscriptions/{id}',
  tags,
  security,
  summary: 'Update a subscription',
  description: 'Replaces every field. Changing the next bill or the interval restarts the schedule from that bill.',
  request: { params, body: json(subscriptionBodySchema) },
  responses: {
    200: jsonResponse('Updated', publicSubscriptionSchema),
    ...common,
    422: errorResponse('Validation failed'),
  },
});

registry.registerPath({
  method: 'patch',
  path: '/subscriptions/{id}/status',
  tags,
  security,
  summary: 'Pause, resume or cancel',
  request: { params, body: json(statusBodySchema) },
  responses: { 200: jsonResponse('Updated', publicSubscriptionSchema), ...common },
});

registry.registerPath({
  method: 'delete',
  path: '/subscriptions/{id}',
  tags,
  security,
  summary: 'Delete a subscription',
  description: 'Expenses already paid for it are kept.',
  request: { params },
  responses: { 204: { description: 'Deleted' }, ...common },
});

registry.registerPath({
  method: 'post',
  path: '/subscriptions/{id}/pay',
  tags,
  security,
  summary: 'Mark the next bill paid',
  description: 'Records an expense (linked to this bill) and moves on to the following bill.',
  request: { params, body: json(payBodySchema) },
  responses: {
    201: jsonResponse(
      'Paid',
      z
        .object({ subscription: publicSubscriptionSchema, expense: publicExpenseSchema })
        .meta({ id: 'SubscriptionPayment' }),
    ),
    ...common,
    409: errorResponse('Not active, or the bill was just paid or skipped'),
    422: errorResponse('Validation failed'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/subscriptions/{id}/skip',
  tags,
  security,
  summary: 'Skip the next bill',
  description: 'Moves on to the following bill without recording an expense.',
  request: { params },
  responses: {
    200: jsonResponse('Skipped', publicSubscriptionSchema),
    ...common,
    409: errorResponse('Not active, or the bill was just paid or skipped'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/subscriptions/{id}/undo',
  tags,
  security,
  summary: 'Undo the last pay or skip',
  description: 'Steps back one bill; if it was paid, deletes that expense.',
  request: { params },
  responses: {
    200: jsonResponse(
      'Undone',
      z
        .object({ subscription: publicSubscriptionSchema, removedExpense: z.boolean() })
        .meta({ id: 'SubscriptionUndo' }),
    ),
    ...common,
    409: errorResponse('Nothing to undo'),
  },
});
