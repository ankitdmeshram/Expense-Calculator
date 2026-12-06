import type { ErrorRequestHandler, RequestHandler } from 'express';
import { logger } from '../config/logger.js';
import { AppError } from '../shared/errors/AppError.js';

export const notFoundHandler: RequestHandler = (req) => {
  throw AppError.notFound(`Route ${req.method} ${req.originalUrl} not found`);
};

/** Last middleware: every error response in the API is shaped here. */
export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ message: err.message, code: err.code, details: err.details });
    return;
  }

  // Malformed JSON body from express.json()
  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({ message: 'Malformed JSON body', code: 'BAD_REQUEST' });
    return;
  }

  logger.error({ err, url: req.originalUrl }, 'Unhandled error');
  res.status(500).json({ message: 'Internal server error', code: 'INTERNAL_ERROR' });
};
