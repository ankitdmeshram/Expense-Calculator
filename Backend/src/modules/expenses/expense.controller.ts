import type { Request, Response } from 'express';
import { parseOrThrow } from '../../shared/validation/parse.js';
import { expenseIdParamsSchema, listExpensesQuerySchema, type ExpenseDto } from './expense.schemas.js';
import type { ExpenseService } from './expense.service.js';

/** HTTP adapter for the signed-in user's expenses. */
export class ExpenseController {
  constructor(private readonly expenses: ExpenseService) {}

  create = async (req: Request<object, unknown, ExpenseDto>, res: Response) => {
    res.status(201).json(await this.expenses.create(req.auth!.userId, req.body));
  };

  list = async (req: Request, res: Response) => {
    res.json(await this.expenses.list(req.auth!.userId, parseOrThrow(listExpensesQuerySchema, req.query)));
  };

  update = async (req: Request<Record<string, string>, unknown, ExpenseDto>, res: Response) => {
    const { id } = parseOrThrow(expenseIdParamsSchema, req.params);
    res.json(await this.expenses.update(req.auth!.userId, id, req.body));
  };

  delete = async (req: Request, res: Response) => {
    const { id } = parseOrThrow(expenseIdParamsSchema, req.params);
    await this.expenses.delete(req.auth!.userId, id);
    res.status(204).end();
  };
}
