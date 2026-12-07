import type { RequestHandler } from 'express';
import type { TokenService } from '../modules/auth/token.service.js';
import type { UserRepository } from '../modules/users/user.repository.js';
import { AppError } from '../shared/errors/AppError.js';

/**
 * Requires a valid `Authorization: Bearer <token>` header and sets `req.auth`.
 * The user is read from the database on every request, so deleting or disabling an account, or changing
 * its role, takes effect immediately instead of when the token expires.
 */
export const authenticate =
  (tokens: TokenService, users: UserRepository): RequestHandler =>
  async (req, _res, next) => {
    const [scheme, token] = req.headers.authorization?.split(' ') ?? [];
    if (scheme !== 'Bearer' || !token) throw AppError.unauthorized();

    const { userId } = tokens.verify(token);
    const user = await users.findById(userId);
    if (!user) throw AppError.unauthorized('Account no longer exists');
    if (user.disabledAt) throw AppError.unauthorized('This account has been disabled');

    req.auth = { userId, role: user.role };
    next();
  };
