import type { Db } from '../../db/prisma.js';
import { Prisma } from '../../generated/prisma/client.js';
import { AppError } from '../../shared/errors/AppError.js';
import type { CreateUserData, UserEntity } from './user.types.js';

/** Data-access contract. Services depend on this, not on Prisma. */
export interface UserRepository {
  findById(id: string): Promise<UserEntity | null>;
  findByEmail(email: string): Promise<UserEntity | null>;
  create(data: CreateUserData): Promise<UserEntity>;
}

export class PrismaUserRepository implements UserRepository {
  constructor(private readonly db: Db) {}

  findById(id: string) {
    return this.db.user.findUnique({ where: { id } });
  }

  findByEmail(email: string) {
    return this.db.user.findUnique({ where: { email } });
  }

  async create(data: CreateUserData) {
    try {
      return await this.db.user.create({ data });
    } catch (error) {
      // Unique constraint — covers two simultaneous sign-ups with the same email.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw AppError.conflict('An account with this email already exists');
      }
      throw error;
    }
  }
}
