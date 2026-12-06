import jwt, { type SignOptions } from 'jsonwebtoken';
import { AppError } from '../../shared/errors/AppError.js';

export interface TokenPayload {
  userId: string;
}

export interface TokenService {
  sign(payload: TokenPayload): string;
  /** Throws 401 if the token is invalid or expired. */
  verify(token: string): TokenPayload;
}

export class JwtTokenService implements TokenService {
  constructor(
    private readonly secret: string,
    private readonly expiresIn: string,
  ) {}

  sign({ userId }: TokenPayload) {
    return jwt.sign({}, this.secret, {
      subject: userId,
      expiresIn: this.expiresIn as SignOptions['expiresIn'],
      algorithm: 'HS256',
    });
  }

  verify(token: string): TokenPayload {
    try {
      const { sub } = jwt.verify(token, this.secret, { algorithms: ['HS256'] }) as jwt.JwtPayload;
      if (!sub) throw new Error('missing subject');
      return { userId: sub };
    } catch {
      throw AppError.unauthorized('Session expired or invalid. Please sign in again.');
    }
  }
}
