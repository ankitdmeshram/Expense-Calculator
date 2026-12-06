import type { RequestHandler } from 'express';
import { z } from 'zod';
import { AppError } from '../shared/errors/AppError.js';

/**
 * Validates and replaces `req.body` with the parsed (typed, trimmed, defaulted) value.
 * Handlers after this can trust the body shape.
 */
export const validateBody =
  (schema: z.ZodType): RequestHandler =>
  (req, _res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      throw AppError.validation(z.flattenError(result.error).fieldErrors);
    }
    req.body = result.data;
    next();
  };
