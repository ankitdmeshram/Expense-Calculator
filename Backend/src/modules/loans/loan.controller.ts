import type { Request, Response } from 'express';
import { parseOrThrow } from '../../shared/validation/parse.js';
import { loanIdParamsSchema, type LoanDto, type LoanPayDto } from './loan.schemas.js';
import type { LoanService } from './loan.service.js';

type WithId<Body> = Request<Record<string, string>, unknown, Body>;
const idOf = (req: Request<Record<string, string>>) => parseOrThrow(loanIdParamsSchema, req.params).id;

/** HTTP adapter for the signed-in user's loans. */
export class LoanController {
  constructor(private readonly loans: LoanService) {}

  list = async (req: Request, res: Response) => {
    res.json(await this.loans.list(req.auth!.userId));
  };

  create = async (req: Request<object, unknown, LoanDto>, res: Response) => {
    res.status(201).json(await this.loans.create(req.auth!.userId, req.body));
  };

  update = async (req: WithId<LoanDto>, res: Response) => {
    res.json(await this.loans.update(req.auth!.userId, idOf(req), req.body));
  };

  delete = async (req: WithId<unknown>, res: Response) => {
    await this.loans.delete(req.auth!.userId, idOf(req));
    res.status(204).end();
  };

  pay = async (req: WithId<LoanPayDto>, res: Response) => {
    res.status(201).json(await this.loans.pay(req.auth!.userId, idOf(req), req.body));
  };

  undo = async (req: WithId<unknown>, res: Response) => {
    res.json(await this.loans.undo(req.auth!.userId, idOf(req)));
  };
}
