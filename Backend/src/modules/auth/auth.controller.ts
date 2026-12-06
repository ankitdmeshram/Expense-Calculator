import type { Request, Response } from 'express';
import type { LoginDto, RegisterDto } from './auth.schemas.js';
import type { AuthService } from './auth.service.js';

/** HTTP adapter: reads the request, calls the service, writes the response. No business rules here. */
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  register = async (req: Request<object, unknown, RegisterDto>, res: Response) => {
    res.status(201).json(await this.auth.register(req.body));
  };

  login = async (req: Request<object, unknown, LoginDto>, res: Response) => {
    res.json(await this.auth.login(req.body));
  };

  me = async (req: Request, res: Response) => {
    res.json(await this.auth.getCurrentUser(req.auth!.userId));
  };

  /** Tokens are stateless JWTs, so the client just discards it. Kept for a future token denylist. */
  logout = (_req: Request, res: Response) => {
    res.status(204).end();
  };
}
