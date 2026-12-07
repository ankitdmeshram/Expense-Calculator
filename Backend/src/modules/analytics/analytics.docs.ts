import { bearerAuth, errorResponse, jsonResponse, registry } from '../../docs/registry.js';
import { summaryQuerySchema, summarySchema } from './analytics.schemas.js';

registry.registerPath({
  method: 'get',
  path: '/analytics/summary',
  tags: ['Analytics'],
  security: [{ [bearerAuth.name]: [] }],
  summary: 'Spending summary for a date range',
  description:
    'Totals, the previous period for comparison, spending by category, over time (zero-filled) and by weekday. ' +
    'Only the signed-in user’s expenses that match the conditions (`where`, `match`), the previous period included.',
  request: { query: summaryQuerySchema },
  responses: {
    200: jsonResponse('The summary', summarySchema),
    401: errorResponse('Missing, invalid or expired token'),
    422: errorResponse('Invalid range or condition'),
  },
});
