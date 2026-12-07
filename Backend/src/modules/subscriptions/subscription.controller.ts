import type { Request, Response } from 'express';
import { parseOrThrow } from '../../shared/validation/parse.js';
import {
  subscriptionIdParamsSchema,
  type PayDto,
  type StatusDto,
  type SubscriptionDto,
} from './subscription.schemas.js';
import type { SubscriptionService } from './subscription.service.js';

type WithId<Body> = Request<Record<string, string>, unknown, Body>;
const idOf = (req: Request<Record<string, string>>) => parseOrThrow(subscriptionIdParamsSchema, req.params).id;

/** HTTP adapter for the signed-in user's subscriptions. */
export class SubscriptionController {
  constructor(private readonly subscriptions: SubscriptionService) {}

  list = async (req: Request, res: Response) => {
    res.json(await this.subscriptions.list(req.auth!.userId));
  };

  create = async (req: Request<object, unknown, SubscriptionDto>, res: Response) => {
    res.status(201).json(await this.subscriptions.create(req.auth!.userId, req.body));
  };

  update = async (req: WithId<SubscriptionDto>, res: Response) => {
    res.json(await this.subscriptions.update(req.auth!.userId, idOf(req), req.body));
  };

  setStatus = async (req: WithId<StatusDto>, res: Response) => {
    res.json(await this.subscriptions.setStatus(req.auth!.userId, idOf(req), req.body));
  };

  delete = async (req: WithId<unknown>, res: Response) => {
    await this.subscriptions.delete(req.auth!.userId, idOf(req));
    res.status(204).end();
  };

  pay = async (req: WithId<PayDto>, res: Response) => {
    res.status(201).json(await this.subscriptions.pay(req.auth!.userId, idOf(req), req.body));
  };

  skip = async (req: WithId<unknown>, res: Response) => {
    res.json(await this.subscriptions.skip(req.auth!.userId, idOf(req)));
  };

  undo = async (req: WithId<unknown>, res: Response) => {
    res.json(await this.subscriptions.undo(req.auth!.userId, idOf(req)));
  };
}
