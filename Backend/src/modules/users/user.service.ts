import { AppError } from '../../shared/errors/AppError.js';
import type { Paginated } from '../../shared/types/pagination.js';
import type { UserRepository } from './user.repository.js';
import { toPublicUser, type ListUsersParams, type PublicUser, type UserRole } from './user.types.js';

/** User management rules (used by admin endpoints). Knows nothing about HTTP or Knex. */
export class UserService {
  constructor(private readonly users: UserRepository) {}

  async list(params: ListUsersParams): Promise<Paginated<PublicUser>> {
    const page = await this.users.list(params);
    return { ...page, items: page.items.map(toPublicUser) };
  }

  async getById(id: string): Promise<PublicUser> {
    const user = await this.users.findById(id);
    if (!user) throw AppError.notFound('User not found');
    return toPublicUser(user);
  }

  async changeRole(actorId: string, targetId: string, role: UserRole): Promise<PublicUser> {
    if (actorId === targetId && role !== 'admin') {
      throw AppError.badRequest("You can't remove your own admin role");
    }
    const target = await this.users.findById(targetId);
    if (!target) throw AppError.notFound('User not found');
    if (target.role === role) return toPublicUser(target);

    await this.ensureNotLastAdmin(target.role, role);
    const updated = await this.users.updateRole(targetId, role);
    if (!updated) throw AppError.notFound('User not found');
    return toPublicUser(updated);
  }

  async delete(actorId: string, targetId: string): Promise<void> {
    if (actorId === targetId) throw AppError.badRequest("You can't delete your own account here");
    const target = await this.users.findById(targetId);
    if (!target) throw AppError.notFound('User not found');

    await this.ensureNotLastAdmin(target.role, null);
    await this.users.delete(targetId);
  }

  /** Keeps at least one admin, so the admin area can never become unreachable. */
  private async ensureNotLastAdmin(currentRole: UserRole, nextRole: UserRole | null) {
    if (currentRole === 'admin' && nextRole !== 'admin' && (await this.users.countByRole('admin')) <= 1) {
      throw AppError.conflict('There must be at least one admin');
    }
  }
}
