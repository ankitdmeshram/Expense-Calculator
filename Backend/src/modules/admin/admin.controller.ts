import type { Request, Response } from 'express';
import { parseOrThrow } from '../../shared/validation/parse.js';
import type { UserService } from '../users/user.service.js';
import type { AuditLog } from './audit.repository.js';
import type { AdminStatsService } from './stats.service.js';
import {
  listAuditQuerySchema,
  listUsersQuerySchema,
  userIdParamsSchema,
  type UpdateRoleDto,
  type UpdateStatusDto,
} from './admin.schemas.js';

/** HTTP adapter for admin user management. All routes are already admin-only. */
export class AdminController {
  constructor(
    private readonly users: UserService,
    private readonly audit: AuditLog,
    private readonly stats: AdminStatsService,
  ) {}

  overview = async (_req: Request, res: Response) => {
    res.json(await this.stats.overview());
  };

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

  updateStatus = async (req: Request<Record<string, string>, unknown, UpdateStatusDto>, res: Response) => {
    const { id } = parseOrThrow(userIdParamsSchema, req.params);
    res.json(await this.users.setDisabled(req.auth!.userId, id, req.body.status === 'disabled'));
  };

  deleteUser = async (req: Request, res: Response) => {
    const { id } = parseOrThrow(userIdParamsSchema, req.params);
    await this.users.delete(req.auth!.userId, id);
    res.status(204).end();
  };

  listAudit = async (req: Request, res: Response) => {
    res.json(await this.audit.list(parseOrThrow(listAuditQuerySchema, req.query)));
  };
}
