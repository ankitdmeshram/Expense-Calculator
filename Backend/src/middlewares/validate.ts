import type { RequestHandler } from 'express';
import type { z } from 'zod';
import { parseOrThrow } from '../shared/validation/parse.js';

/**
 * Validates and replaces `req.body` with the parsed (typed, trimmed, defaulted) value.
 * Handlers after this can trust the body shape.
 */
export const validateBody =
  (schema: z.ZodType): RequestHandler =>
  (req, _res, next) => {
    req.body = parseOrThrow(schema, req.body);
    next();
  };
