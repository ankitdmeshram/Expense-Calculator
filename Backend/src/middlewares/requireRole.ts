import type { RequestHandler } from 'express';
import type { UserRole } from '../modules/users/user.types.js';
import { AppError } from '../shared/errors/AppError.js';

/**
 * Allows the request only if the signed-in user has one of `roles`. Use after `authenticate`, which reads
 * the role from the database (not from the token), so promoting or demoting someone takes effect immediately.
 */
export const requireRole =
  (...roles: UserRole[]): RequestHandler =>
  (req, _res, next) => {
    if (!req.auth) throw AppError.unauthorized();
    if (!roles.includes(req.auth.role)) throw AppError.forbidden('Admins only');
    next();
  };
