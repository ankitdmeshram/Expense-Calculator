import bcrypt from 'bcryptjs';

export interface PasswordService {
  hash(plain: string): Promise<string>;
  verify(plain: string, hash: string): Promise<boolean>;
}

export class BcryptPasswordService implements PasswordService {
  constructor(private readonly rounds = 12) {}

  hash(plain: string) {
    return bcrypt.hash(plain, this.rounds);
  }

  verify(plain: string, hash: string) {
    return bcrypt.compare(plain, hash);
  }
}
