import type { RequestHandler } from 'express';
import type { TokenService } from '../modules/auth/token.service.js';
import { AppError } from '../shared/errors/AppError.js';

/** Requires a valid `Authorization: Bearer <token>` header and sets `req.auth`. */
export const authenticate =
  (tokens: TokenService): RequestHandler =>
  (req, _res, next) => {
    const [scheme, token] = req.headers.authorization?.split(' ') ?? [];
    if (scheme !== 'Bearer' || !token) throw AppError.unauthorized();

    req.auth = { userId: tokens.verify(token).userId };
    next();
  };
