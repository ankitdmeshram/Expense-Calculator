import { z } from 'zod';
import { bearerAuth, errorResponse, jsonResponse, registry } from '../../docs/registry.js';
import { publicExpenseSchema } from '../expenses/expense.schemas.js';
import { loanBodySchema, loanIdParamsSchema, loanPayBodySchema, publicLoanSchema } from './loan.schemas.js';

const tags = ['Loans'];
const security = [{ [bearerAuth.name]: [] }];
const json = <T extends z.ZodType>(schema: T) => ({ content: { 'application/json': { schema } } });
const params = loanIdParamsSchema;
const common = {
  401: errorResponse('Missing, invalid or expired token'),
  404: errorResponse('Loan not found'),
};

registry.registerPath({
  method: 'get',
  path: '/loans',
  tags,
  security,
  summary: 'List my loans',
  description: 'Loans being repaid first (soonest EMI first), then repaid ones. Not paginated.',
  responses: { 200: jsonResponse('All your loans', z.array(publicLoanSchema)), 401: common[401] },
});

registry.registerPath({
  method: 'post',
  path: '/loans',
  tags,
  security,
  summary: 'Add a loan',
  description:
    'Fixed rate. The first EMI date’s day of the month becomes the EMI day. `instalmentsPaid` EMIs count as ' +
    'paid before tracking started. Without `emi`, it is calculated.',
  request: { body: json(loanBodySchema) },
  responses: {
    201: jsonResponse('Created', publicLoanSchema),
    401: common[401],
    422: errorResponse('Validation failed'),
  },
});

registry.registerPath({
  method: 'put',
  path: '/loans/{id}',
  tags,
  security,
  summary: 'Update a loan',
  description: 'Replaces every field. If the next EMI moves, “undo” history restarts from it.',
  request: { params, body: json(loanBodySchema) },
  responses: { 200: jsonResponse('Updated', publicLoanSchema), ...common, 422: errorResponse('Validation failed') },
});

registry.registerPath({
  method: 'delete',
  path: '/loans/{id}',
  tags,
  security,
  summary: 'Delete a loan',
  description: 'Expenses already paid for it are kept.',
  request: { params },
  responses: { 204: { description: 'Deleted' }, ...common },
});

registry.registerPath({
  method: 'post',
  path: '/loans/{id}/pay',
  tags,
  security,
  summary: 'Mark the next EMI paid',
  description: 'Records an expense (linked to this EMI) and moves on to the following EMI.',
  request: { params, body: json(loanPayBodySchema) },
  responses: {
    201: jsonResponse(
      'Paid',
      z.object({ loan: publicLoanSchema, expense: publicExpenseSchema }).meta({ id: 'LoanPayment' }),
    ),
    ...common,
    409: errorResponse('Already repaid, or the EMI was just paid'),
    422: errorResponse('Validation failed'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/loans/{id}/undo',
  tags,
  security,
  summary: 'Undo the last EMI paid',
  description: 'Steps back one EMI and deletes the expense that paid it.',
  request: { params },
  responses: {
    200: jsonResponse(
      'Undone',
      z.object({ loan: publicLoanSchema, removedExpense: z.boolean() }).meta({ id: 'LoanUndo' }),
    ),
    ...common,
    409: errorResponse('Nothing to undo'),
  },
});
