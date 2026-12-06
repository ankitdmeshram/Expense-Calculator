import type { Request, Response } from 'express';
import { parseOrThrow } from '../../shared/validation/parse.js';
import type { UserService } from '../users/user.service.js';
import { listUsersQuerySchema, userIdParamsSchema, type UpdateRoleDto } from './admin.schemas.js';

/** HTTP adapter for admin user management. All routes are already admin-only. */
export class AdminController {
  constructor(private readonly users: UserService) {}

  listUsers = async (req: Request, res: Response) => {
    res.json(await this.users.list(parseOrThrow(listUsersQuerySchema, req.query)));
  };

  getUser = async (req: Request, res: Response) => {
    const { id } = parseOrThrow(userIdParamsSchema, req.params);
    res.json(await this.users.getById(id));
  };

  updateRole = async (req: Request<Record<string, string>, unknown, UpdateRoleDto>, res: Response) => {
    const { id } = parseOrThrow(userIdParamsSchema, req.params);
    res.json(await this.users.changeRole(req.auth!.userId, id, req.body.role));
  };

  deleteUser = async (req: Request, res: Response) => {
    const { id } = parseOrThrow(userIdParamsSchema, req.params);
    await this.users.delete(req.auth!.userId, id);
    res.status(204).end();
  };
}
