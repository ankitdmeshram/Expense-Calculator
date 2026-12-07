import { AppError } from '../../shared/errors/AppError.js';
import type { UserRepository } from '../users/user.repository.js';
import { toPublicUser, type PublicUser } from '../users/user.types.js';
import type { LoginDto, RegisterDto } from './auth.schemas.js';
import type { PasswordService } from './password.service.js';
import type { TokenService } from './token.service.js';

export interface AuthResult {
  user: PublicUser;
  token: string;
}

/** Business rules for sign-up and sign-in. Knows nothing about HTTP or the database library. */
export class AuthService {
  /** Compared against when the email is unknown, so response time doesn't reveal which emails exist. */
  private dummyHash: Promise<string>;

  constructor(
    private readonly users: UserRepository,
    private readonly passwords: PasswordService,
    private readonly tokens: TokenService,
  ) {
    this.dummyHash = passwords.hash('dummy-password-for-timing');
  }

  async register({ name, email, password }: RegisterDto): Promise<AuthResult> {
    if (await this.users.findByEmail(email)) {
      throw AppError.conflict('An account with this email already exists');
    }
    const user = await this.users.create({ name, email, passwordHash: await this.passwords.hash(password) });
    return this.issue(user.id, toPublicUser(user));
  }

  async login({ email, password }: LoginDto): Promise<AuthResult> {
    const user = await this.users.findByEmail(email);
    const valid = await this.passwords.verify(password, user?.passwordHash ?? (await this.dummyHash));
    if (!user || !valid) throw AppError.unauthorized('Invalid email or password');
    // Only revealed after the right password, so it doesn't tell strangers the account exists.
    if (user.disabledAt) throw AppError.forbidden('This account has been disabled. Contact an administrator.');
    return this.issue(user.id, toPublicUser(user));
  }

  async getCurrentUser(userId: string): Promise<PublicUser> {
    const user = await this.users.findById(userId);
    if (!user) throw AppError.unauthorized('Account no longer exists');
    return toPublicUser(user);
  }

  private issue(userId: string, user: PublicUser): AuthResult {
    return { user, token: this.tokens.sign({ userId }) };
  }
}
