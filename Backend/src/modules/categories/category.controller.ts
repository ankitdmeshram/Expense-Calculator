import type { Request, Response } from 'express';
import { parseOrThrow } from '../../shared/validation/parse.js';
import { categoryIdParamsSchema, type CategoryDto } from './category.schemas.js';
import type { CategoryService } from './category.service.js';

/** HTTP adapter for the signed-in user's categories. */
export class CategoryController {
  constructor(private readonly categories: CategoryService) {}

  list = async (req: Request, res: Response) => {
    res.json(await this.categories.list(req.auth!.userId));
  };

  create = async (req: Request<object, unknown, CategoryDto>, res: Response) => {
    res.status(201).json(await this.categories.create(req.auth!.userId, req.body));
  };

  update = async (req: Request<Record<string, string>, unknown, CategoryDto>, res: Response) => {
    const { id } = parseOrThrow(categoryIdParamsSchema, req.params);
    res.json(await this.categories.update(req.auth!.userId, id, req.body));
  };

  delete = async (req: Request, res: Response) => {
    const { id } = parseOrThrow(categoryIdParamsSchema, req.params);
    await this.categories.delete(req.auth!.userId, id);
    res.status(204).end();
  };
}
