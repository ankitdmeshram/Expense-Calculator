import 'express';
import type { UserRole } from '../../modules/users/user.types.js';

declare global {
  namespace Express {
    interface Request {
      /** Set by the `authenticate` middleware. */
      auth?: { userId: string; role: UserRole };
    }
  }
}
