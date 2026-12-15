import type { Request, Response } from "express";
import { parseOrThrow } from "../../shared/validation/parse.js";
import {
  billIdParamsSchema,
  type BillDto,
  type BillPayDto,
  type BillStatusDto,
} from "./bill.schemas.js";
import type { BillService } from "./bill.service.js";

type WithId<Body> = Request<Record<string, string>, unknown, Body>;
const idOf = (req: Request<Record<string, string>>) =>
  parseOrThrow(billIdParamsSchema, req.params).id;

/** HTTP adapter for the signed-in user's bills. */
export class BillController {
  constructor(private readonly bills: BillService) {}

  list = async (req: Request, res: Response) => {
    res.json(await this.bills.list(req.auth!.userId));
  };

  create = async (req: Request<object, unknown, BillDto>, res: Response) => {
    res.status(201).json(await this.bills.create(req.auth!.userId, req.body));
  };

  update = async (req: WithId<BillDto>, res: Response) => {
    res.json(await this.bills.update(req.auth!.userId, idOf(req), req.body));
  };

  setStatus = async (req: WithId<BillStatusDto>, res: Response) => {
    res.json(await this.bills.setStatus(req.auth!.userId, idOf(req), req.body));
  };

  delete = async (req: WithId<unknown>, res: Response) => {
    await this.bills.delete(req.auth!.userId, idOf(req));
    res.status(204).end();
  };

  pay = async (req: WithId<BillPayDto>, res: Response) => {
    res
      .status(201)
      .json(await this.bills.pay(req.auth!.userId, idOf(req), req.body));
  };

  skip = async (req: WithId<unknown>, res: Response) => {
    res.json(await this.bills.skip(req.auth!.userId, idOf(req)));
  };

  undo = async (req: WithId<unknown>, res: Response) => {
    res.json(await this.bills.undo(req.auth!.userId, idOf(req)));
  };
}
