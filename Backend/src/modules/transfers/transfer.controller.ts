import type { Request, Response } from 'express';
import { parseOrThrow } from '../../shared/validation/parse.js';
import { listTransfersQuerySchema, transferIdParamsSchema, type TransferDto } from './transfer.schemas.js';
import type { TransferService } from './transfer.service.js';

type WithId<Body> = Request<Record<string, string>, unknown, Body>;
const idOf = (req: Request<Record<string, string>>) => parseOrThrow(transferIdParamsSchema, req.params).id;

/** HTTP adapter for the signed-in user's transfers between their accounts. */
export class TransferController {
  constructor(private readonly transfers: TransferService) {}

  list = async (req: Request, res: Response) => {
    res.json(await this.transfers.list(req.auth!.userId, parseOrThrow(listTransfersQuerySchema, req.query)));
  };

  find = async (req: WithId<unknown>, res: Response) => {
    res.json(await this.transfers.find(req.auth!.userId, idOf(req)));
  };

  create = async (req: Request<object, unknown, TransferDto>, res: Response) => {
    res.status(201).json(await this.transfers.create(req.auth!.userId, req.body));
  };

  update = async (req: WithId<TransferDto>, res: Response) => {
    res.json(await this.transfers.update(req.auth!.userId, idOf(req), req.body));
  };

  delete = async (req: WithId<unknown>, res: Response) => {
    await this.transfers.delete(req.auth!.userId, idOf(req));
    res.status(204).end();
  };
}
