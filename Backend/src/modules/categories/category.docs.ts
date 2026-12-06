import { z } from 'zod';
import { bearerAuth, errorResponse, jsonResponse, registry } from '../../docs/registry.js';
import { categoryBodySchema, categoryIdParamsSchema, publicCategorySchema } from './category.schemas.js';

const tags = ['Categories'];
const security = [{ [bearerAuth.name]: [] }];
const body = { content: { 'application/json': { schema: categoryBodySchema } } };
const unauthorized = { 401: errorResponse('Missing, invalid or expired token') };

registry.registerPath({
  method: 'get',
  path: '/categories',
  tags,
  security,
  summary: 'List my categories',
  description: 'Built-in categories first (shared, read-only), then your own by name. Not paginated.',
  responses: { 200: jsonResponse('All categories you can use', z.array(publicCategorySchema)), ...unauthorized },
});

registry.registerPath({
  method: 'post',
  path: '/categories',
  tags,
  security,
  summary: 'Create a category',
  request: { body },
  responses: {
    201: jsonResponse('Created category', publicCategorySchema),
    400: errorResponse('Too many categories'),
    ...unauthorized,
    409: errorResponse('You already have a category with that name'),
    422: errorResponse('Validation failed'),
  },
});

registry.registerPath({
  method: 'put',
  path: '/categories/{id}',
  tags,
  security,
  summary: 'Update one of your categories',
  description: 'Replaces name, icon and colour. Built-in categories cannot be changed.',
  request: { params: categoryIdParamsSchema, body },
  responses: {
    200: jsonResponse('Updated category', publicCategorySchema),
    ...unauthorized,
    403: errorResponse('Built-in category'),
    404: errorResponse('Category not found'),
    409: errorResponse('You already have a category with that name'),
    422: errorResponse('Validation failed'),
  },
});

registry.registerPath({
  method: 'delete',
  path: '/categories/{id}',
  tags,
  security,
  summary: 'Delete one of your categories',
  description: 'Its expenses are moved to “Other”. Built-in categories cannot be deleted.',
  request: { params: categoryIdParamsSchema },
  responses: {
    204: { description: 'Deleted' },
    ...unauthorized,
    403: errorResponse('Built-in category'),
    404: errorResponse('Category not found'),
  },
});
