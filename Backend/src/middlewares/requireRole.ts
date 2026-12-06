import type { RequestHandler } from 'express';
import type { UserRepository } from '../modules/users/user.repository.js';
import type { UserRole } from '../modules/users/user.types.js';
import { AppError } from '../shared/errors/AppError.js';

/**
 * Allows the request only if the signed-in user has one of `roles`. Use after `authenticate`.
 * The role is read from the database on every request (not from the token), so promoting or
 * demoting someone takes effect immediately.
 */
export const requireRole =
  (users: UserRepository, ...roles: UserRole[]): RequestHandler =>
  async (req, _res, next) => {
    if (!req.auth) throw AppError.unauthorized();
    const user = await users.findById(req.auth.userId);
    if (!user) throw AppError.unauthorized('Account no longer exists');
    if (!roles.includes(user.role)) throw AppError.forbidden('Admins only');
    next();
  };
