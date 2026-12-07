import { logger } from '../../config/logger.js';
import { AppError } from '../../shared/errors/AppError.js';
import type { Paginated } from '../../shared/types/pagination.js';
import type { AuditLog } from '../admin/audit.repository.js';
import type { UserRepository } from './user.repository.js';
import { toAdminUser, type AdminUser, type ListUsersParams, type UserEntity, type UserRole } from './user.types.js';

/** User management rules (used by admin endpoints). Knows nothing about HTTP or Knex. */
export class UserService {
  constructor(
    private readonly users: UserRepository,
    private readonly audit: AuditLog,
  ) {}

  async list(params: ListUsersParams): Promise<Paginated<AdminUser>> {
    const page = await this.users.list(params);
    return { ...page, items: page.items.map(toAdminUser) };
  }

  async getById(id: string): Promise<AdminUser> {
    return toAdminUser(await this.find(this.users, id));
  }

  async changeRole(actorId: string, targetId: string, role: UserRole): Promise<AdminUser> {
    if (actorId === targetId && role !== 'admin') {
      throw AppError.badRequest("You can't remove your own admin role");
    }
    const { before, after } = await this.users.withAdminLock(async (users, activeAdmins) => {
      const target = await this.find(users, targetId);
      if (target.role === role) return { before: target, after: target };
      if (role === 'admin' && target.disabledAt) {
        throw AppError.conflict('Enable this account before making it an admin');
      }
      if (target.role === 'admin' && !target.disabledAt && activeAdmins <= 1) {
        throw AppError.conflict('There must be at least one admin');
      }
      const updated = await users.updateRole(targetId, role);
      if (!updated) throw AppError.notFound('User not found');
      return { before: target, after: updated };
    });

    if (before.role !== after.role) {
      await this.record(actorId, 'user.role_changed', after, { from: before.role, to: after.role });
    }
    return toAdminUser(after);
  }

  /** Disabling keeps the user's data but blocks sign-in and invalidates their tokens at once. */
  async setDisabled(actorId: string, targetId: string, disabled: boolean): Promise<AdminUser> {
    if (actorId === targetId) throw AppError.badRequest("You can't disable your own account");

    // Under the admin lock so a concurrent promotion can't produce a disabled admin.
    const { changed, user } = await this.users.withAdminLock(async (users) => {
      const target = await this.find(users, targetId);
      if (!!target.disabledAt === disabled) return { changed: false, user: target };
      if (disabled && target.role === 'admin') {
        throw AppError.conflict('Remove the admin role before disabling this account');
      }
      const updated = await users.setDisabledAt(targetId, disabled ? new Date() : null);
      if (!updated) throw AppError.notFound('User not found');
      return { changed: true, user: updated };
    });

    if (changed) await this.record(actorId, disabled ? 'user.disabled' : 'user.enabled', user);
    return toAdminUser(user);
  }

  async delete(actorId: string, targetId: string): Promise<void> {
    if (actorId === targetId) throw AppError.badRequest("You can't delete your own account here");

    const deleted = await this.users.withAdminLock(async (users, activeAdmins) => {
      const target = await this.find(users, targetId);
      if (target.role === 'admin' && !target.disabledAt && activeAdmins <= 1) {
        throw AppError.conflict('There must be at least one admin');
      }
      await users.delete(targetId);
      return target;
    });

    await this.record(actorId, 'user.deleted', deleted, { name: deleted.name, role: deleted.role });
  }

  private async find(users: UserRepository, id: string): Promise<UserEntity> {
    const user = await users.findById(id);
    if (!user) throw AppError.notFound('User not found');
    return user;
  }

  /**
   * Called after the change is committed. A failure here is logged, not thrown: the change did happen,
   * so reporting an error to the admin would be wrong.
   */
  private async record(actorId: string, action: string, target: UserEntity, details?: Record<string, unknown>) {
    const entry = { actorId, action, targetId: target.id, targetEmail: target.email, details: details ?? null };
    try {
      const actor = await this.users.findById(actorId);
      await this.audit.record({ ...entry, actorEmail: actor?.email ?? '(unknown)' });
    } catch (err) {
      logger.error({ err, auditEntry: entry }, 'Failed to write admin audit log entry');
    }
  }
}
