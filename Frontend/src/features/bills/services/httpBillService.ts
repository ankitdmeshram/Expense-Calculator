import { httpClient } from "@/services/http/httpClient";
import type {
  Bill,
  BillPaymentResult,
  BillUndoResult,
} from "../types/bill.types";
import type { BillService } from "./billService.types";

const one = (id: string) => `/bills/${encodeURIComponent(id)}`;

export const httpBillService: BillService = {
  list: (signal) => httpClient.get<Bill[]>("/bills", { signal }),
  create: (input) => httpClient.post<Bill>("/bills", input),
  update: (id, input) => httpClient.put<Bill>(one(id), input),
  setStatus: (id, status) =>
    httpClient.patch<Bill>(`${one(id)}/status`, { status }),
  remove: (id) => httpClient.delete<void>(one(id)),
  pay: (id, input) =>
    httpClient.post<BillPaymentResult>(`${one(id)}/pay`, input),
  skip: (id) => httpClient.post<Bill>(`${one(id)}/skip`),
  undo: (id) => httpClient.post<BillUndoResult>(`${one(id)}/undo`),
};
