import type { Request, Response } from 'express';
import { parseOrThrow } from '../../shared/validation/parse.js';
import { listExpensesQuerySchema, type CreateExpenseDto } from './expense.schemas.js';
import type { ExpenseService } from './expense.service.js';

/** HTTP adapter for the signed-in user's expenses. */
export class ExpenseController {
  constructor(private readonly expenses: ExpenseService) {}

  create = async (req: Request<object, unknown, CreateExpenseDto>, res: Response) => {
    res.status(201).json(await this.expenses.create(req.auth!.userId, req.body));
  };

  list = async (req: Request, res: Response) => {
    res.json(await this.expenses.list(req.auth!.userId, parseOrThrow(listExpensesQuerySchema, req.query)));
  };
}
