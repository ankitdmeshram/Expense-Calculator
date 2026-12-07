import { rateLimit } from 'express-rate-limit';

/** Slows down password guessing on login/register. */
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many attempts. Please try again later.', code: 'RATE_LIMITED' },
});

/** Caps admin API use per IP, limiting the damage a stolen admin token can do in a burst. */
export const adminRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many requests. Please slow down.', code: 'RATE_LIMITED' },
});
