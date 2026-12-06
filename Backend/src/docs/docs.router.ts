import { Router } from 'express';
import swaggerUi from 'swagger-ui-express';
import { buildOpenApiDocument } from './openapi.js';

/** Serves Swagger UI at /api/docs and the raw spec at /api/docs/openapi.json. */
export function createDocsRouter(): Router {
  const document = buildOpenApiDocument();
  const router = Router();

  router.get('/openapi.json', (_req, res) => {
    res.json(document);
  });
  router.use(
    '/',
    swaggerUi.serve,
    swaggerUi.setup(document, {
      customSiteTitle: 'Expense Analyzer API',
      swaggerOptions: { persistAuthorization: true },
    }),
  );

  return router;
}
