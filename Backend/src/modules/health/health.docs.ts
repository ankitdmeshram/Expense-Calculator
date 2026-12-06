import { z } from 'zod';
import { jsonResponse, registry } from '../../docs/registry.js';

const healthSchema = z
  .object({
    status: z.enum(['ok', 'degraded']),
    database: z.enum(['up', 'down']),
  })
  .meta({ id: 'Health' });

registry.registerPath({
  method: 'get',
  path: '/health',
  tags: ['Health'],
  summary: 'Service and database status',
  responses: {
    200: jsonResponse('Service is healthy', healthSchema),
    503: jsonResponse('Database unreachable', healthSchema),
  },
});
