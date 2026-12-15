import { isDuplicateKeyError } from '../../db/errors.js';
import { AppError } from '../../shared/errors/AppError.js';
import type { CategoryRepository } from './category.repository.js';
import type { CategoryDto } from './category.schemas.js';
import {
  FALLBACK_CATEGORY_ID,
  MAX_CUSTOM_CATEGORIES,
  toPublicCategory,
  type CategoryEntity,
  type PublicCategory,
} from './category.types.js';

/** Category rules. Knows nothing about HTTP or Knex. */
export class CategoryService {
  constructor(private readonly categories: CategoryRepository) {}

  async list(userId: string): Promise<PublicCategory[]> {
    return (await this.categories.listForUser(userId)).map(toPublicCategory);
  }

  async create(userId: string, dto: CategoryDto): Promise<PublicCategory> {
    if ((await this.categories.countCustom(userId)) >= MAX_CUSTOM_CATEGORIES) {
      throw AppError.badRequest(`You can have at most ${MAX_CUSTOM_CATEGORIES} categories of your own`);
    }
    await this.ensureNameFree(userId, dto.name);
    return toPublicCategory(await this.withDuplicateCheck(dto.name, () => this.categories.create(userId, dto)));
  }

  async update(userId: string, id: string, dto: CategoryDto): Promise<PublicCategory> {
    await this.findOwn(userId, id);
    await this.ensureNameFree(userId, dto.name, id);
    const updated = await this.withDuplicateCheck(dto.name, () => this.categories.update(userId, id, dto));
    if (!updated) throw AppError.notFound('Category not found');
    return toPublicCategory(updated);
  }

  /** Expenses, subscriptions, loans and bills in the deleted category move to "Other", so nothing is ever lost. */
  async delete(userId: string, id: string): Promise<void> {
    await this.findOwn(userId, id);
    if (!(await this.categories.deleteAndReassign(userId, id, FALLBACK_CATEGORY_ID))) {
      throw AppError.notFound('Category not found');
    }
  }

  /** Throws unless the category exists for this user AND is theirs to change (not built-in). */
  private async findOwn(userId: string, id: string): Promise<CategoryEntity> {
    const category = await this.categories.findAccessible(userId, id);
    if (!category) throw AppError.notFound('Category not found');
    if (category.userId === null) throw AppError.forbidden("Default categories can't be changed or deleted");
    return category;
  }

  private async ensureNameFree(userId: string, name: string, exceptId?: string) {
    const existing = await this.categories.findByName(userId, name);
    if (existing && existing.id !== exceptId) throw this.nameTaken(existing.name);
  }

  /** The unique index still catches two requests racing past ensureNameFree. */
  private async withDuplicateCheck<T>(name: string, write: () => Promise<T>): Promise<T> {
    try {
      return await write();
    } catch (error) {
      if (isDuplicateKeyError(error)) throw this.nameTaken(name);
      throw error;
    }
  }

  private nameTaken(name: string) {
    return AppError.conflict(`You already have a category called “${name}”`);
  }
}
