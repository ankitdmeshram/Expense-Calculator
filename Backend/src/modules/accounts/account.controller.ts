import type { Request, Response } from 'express';
import { parseOrThrow } from '../../shared/validation/parse.js';
import {
  accountIdParamsSchema,
  activityQuerySchema,
  balanceParamsSchema,
  expectedQuerySchema,
  netWorthQuerySchema,
  todayQuerySchema,
  type AccountCreateDto,
  type AccountDto,
  type BalancesDto,
} from './account.schemas.js';
import type { AccountService } from './account.service.js';

type WithId<Body> = Request<Record<string, string>, unknown, Body>;
const idOf = (req: Request<Record<string, string>>) => parseOrThrow(accountIdParamsSchema, req.params).id;

/** HTTP adapter for the signed-in user's accounts, their balances and net worth. */
export class AccountController {
  constructor(private readonly accounts: AccountService) {}

  list = async (req: Request, res: Response) => {
    const { today } = parseOrThrow(todayQuerySchema, req.query);
    res.json(await this.accounts.list(req.auth!.userId, today));
  };

  expected = async (req: Request, res: Response) => {
    const { asOf } = parseOrThrow(expectedQuerySchema, req.query);
    res.json(await this.accounts.expected(req.auth!.userId, asOf));
  };

  activity = async (req: WithId<unknown>, res: Response) => {
    const { limit } = parseOrThrow(activityQuerySchema, req.query);
    res.json(await this.accounts.activity(req.auth!.userId, idOf(req), limit));
  };

  create = async (req: Request<object, unknown, AccountCreateDto>, res: Response) => {
    res.status(201).json(await this.accounts.create(req.auth!.userId, req.body));
  };

  update = async (req: WithId<AccountDto>, res: Response) => {
    res.json(await this.accounts.update(req.auth!.userId, idOf(req), req.body));
  };

  delete = async (req: WithId<unknown>, res: Response) => {
    await this.accounts.delete(req.auth!.userId, idOf(req));
    res.status(204).end();
  };

  archive = async (req: WithId<unknown>, res: Response) => {
    res.json(await this.accounts.archive(req.auth!.userId, idOf(req)));
  };

  restore = async (req: WithId<unknown>, res: Response) => {
    res.json(await this.accounts.restore(req.auth!.userId, idOf(req)));
  };

  balances = async (req: WithId<unknown>, res: Response) => {
    res.json(await this.accounts.balances(req.auth!.userId, idOf(req)));
  };

  saveBalances = async (req: Request<object, unknown, BalancesDto>, res: Response) => {
    res.json(await this.accounts.saveBalances(req.auth!.userId, req.body));
  };

  deleteBalance = async (req: WithId<unknown>, res: Response) => {
    const { id, date } = parseOrThrow(balanceParamsSchema, req.params);
    res.json(await this.accounts.deleteBalance(req.auth!.userId, id, date));
  };

  netWorth = async (req: Request, res: Response) => {
    const { months, today } = parseOrThrow(netWorthQuerySchema, req.query);
    res.json(await this.accounts.netWorth(req.auth!.userId, months, today));
  };
}
