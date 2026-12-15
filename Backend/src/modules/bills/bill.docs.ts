import { z } from "zod";
import {
  bearerAuth,
  errorResponse,
  jsonResponse,
  registry,
} from "../../docs/registry.js";
import { publicExpenseSchema } from "../expenses/expense.schemas.js";
import {
  billBodySchema,
  billIdParamsSchema,
  billPayBodySchema,
  billStatusBodySchema,
  publicBillSchema,
} from "./bill.schemas.js";

const tags = ["Bills"];
const security = [{ [bearerAuth.name]: [] }];
const json = <T extends z.ZodType>(schema: T) => ({
  content: { "application/json": { schema } },
});
const params = billIdParamsSchema;
const common = {
  401: errorResponse("Missing, invalid or expired token"),
  404: errorResponse("Bill not found"),
};

registry.registerPath({
  method: "get",
  path: "/bills",
  tags,
  security,
  summary: "List my bills",
  description:
    "Active first (soonest due first), then paused, then stopped. Not paginated.",
  responses: {
    200: jsonResponse("All your bills", z.array(publicBillSchema)),
    401: common[401],
  },
});

registry.registerPath({
  method: "post",
  path: "/bills",
  tags,
  security,
  summary: "Add a bill",
  description:
    "For bills whose amount changes (electricity, water, phone). The next bill’s day becomes its due day.",
  request: { body: json(billBodySchema) },
  responses: {
    201: jsonResponse("Created", publicBillSchema),
    401: common[401],
    422: errorResponse("Validation failed"),
  },
});

registry.registerPath({
  method: "put",
  path: "/bills/{id}",
  tags,
  security,
  summary: "Update a bill",
  description:
    "Replaces every field. Changing the next bill or the interval restarts the schedule from that bill.",
  request: { params, body: json(billBodySchema) },
  responses: {
    200: jsonResponse("Updated", publicBillSchema),
    ...common,
    422: errorResponse("Validation failed"),
  },
});

registry.registerPath({
  method: "patch",
  path: "/bills/{id}/status",
  tags,
  security,
  summary: "Pause, resume or stop",
  request: { params, body: json(billStatusBodySchema) },
  responses: { 200: jsonResponse("Updated", publicBillSchema), ...common },
});

registry.registerPath({
  method: "delete",
  path: "/bills/{id}",
  tags,
  security,
  summary: "Delete a bill",
  description: "Expenses already paid for it are kept.",
  request: { params },
  responses: { 204: { description: "Deleted" }, ...common },
});

registry.registerPath({
  method: "post",
  path: "/bills/{id}/pay",
  tags,
  security,
  summary: "Mark the next bill paid",
  description:
    "Records an expense of the amount it came to (linked to this bill) and moves on to the next bill.",
  request: { params, body: json(billPayBodySchema) },
  responses: {
    201: jsonResponse(
      "Paid",
      z
        .object({ bill: publicBillSchema, expense: publicExpenseSchema })
        .meta({ id: "BillPayment" }),
    ),
    ...common,
    409: errorResponse("Not active, or the bill was just paid or skipped"),
    422: errorResponse("Validation failed"),
  },
});

registry.registerPath({
  method: "post",
  path: "/bills/{id}/skip",
  tags,
  security,
  summary: "Skip the next bill",
  description: "Moves on to the next bill without recording an expense.",
  request: { params },
  responses: {
    200: jsonResponse("Skipped", publicBillSchema),
    ...common,
    409: errorResponse("Not active, or the bill was just paid or skipped"),
  },
});

registry.registerPath({
  method: "post",
  path: "/bills/{id}/undo",
  tags,
  security,
  summary: "Undo the last pay or skip",
  description: "Steps back one bill; if it was paid, deletes that expense.",
  request: { params },
  responses: {
    200: jsonResponse(
      "Undone",
      z
        .object({ bill: publicBillSchema, removedExpense: z.boolean() })
        .meta({ id: "BillUndo" }),
    ),
    ...common,
    409: errorResponse("Nothing to undo"),
  },
});
