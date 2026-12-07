import type { Request, Response } from 'express';
import { parseOrThrow } from '../../shared/validation/parse.js';
import {
  incomeIdParamsSchema,
  incomeSummaryQuerySchema,
  listIncomesQuerySchema,
  type IncomeDto,
} from './income.schemas.js';
import type { IncomeService } from './income.service.js';

type WithId<Body> = Request<Record<string, string>, unknown, Body>;
const idOf = (req: Request<Record<string, string>>) => parseOrThrow(incomeIdParamsSchema, req.params).id;

/** HTTP adapter for the signed-in user's income. */
export class IncomeController {
  constructor(private readonly incomes: IncomeService) {}

  list = async (req: Request, res: Response) => {
    res.json(await this.incomes.list(req.auth!.userId, parseOrThrow(listIncomesQuerySchema, req.query)));
  };

  summary = async (req: Request, res: Response) => {
    res.json(await this.incomes.summary(req.auth!.userId, parseOrThrow(incomeSummaryQuerySchema, req.query)));
  };

  find = async (req: WithId<unknown>, res: Response) => {
    res.json(await this.incomes.find(req.auth!.userId, idOf(req)));
  };

  create = async (req: Request<object, unknown, IncomeDto>, res: Response) => {
    res.status(201).json(await this.incomes.create(req.auth!.userId, req.body));
  };

  update = async (req: WithId<IncomeDto>, res: Response) => {
    res.json(await this.incomes.update(req.auth!.userId, idOf(req), req.body));
  };

  delete = async (req: WithId<unknown>, res: Response) => {
    await this.incomes.delete(req.auth!.userId, idOf(req));
    res.status(204).end();
  };
}
