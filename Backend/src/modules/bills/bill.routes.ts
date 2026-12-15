import { Router, type RequestHandler } from "express";
import { validateBody } from "../../middlewares/validate.js";
import type { BillController } from "./bill.controller.js";
import {
  billBodySchema,
  billPayBodySchema,
  billStatusBodySchema,
} from "./bill.schemas.js";

/** /api/bills: the signed-in user's bills (amount varies each time) and their payments. */
export function createBillRouter(
  controller: BillController,
  requireAuth: RequestHandler,
): Router {
  const router = Router();
  router.use(requireAuth);

  router.get("/", controller.list);
  router.post("/", validateBody(billBodySchema), controller.create);
  router.put("/:id", validateBody(billBodySchema), controller.update);
  router.patch(
    "/:id/status",
    validateBody(billStatusBodySchema),
    controller.setStatus,
  );
  router.delete("/:id", controller.delete);
  router.post("/:id/pay", validateBody(billPayBodySchema), controller.pay);
  router.post("/:id/skip", controller.skip);
  router.post("/:id/undo", controller.undo);

  return router;
}
