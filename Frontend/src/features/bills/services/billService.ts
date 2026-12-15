import { env } from "@/config/env";
import type { BillService } from "./billService.types";
import { httpBillService } from "./httpBillService";
import { mockBillService } from "./mockBillService";

export const billService: BillService = env.useMockApi
  ? mockBillService
  : httpBillService;
