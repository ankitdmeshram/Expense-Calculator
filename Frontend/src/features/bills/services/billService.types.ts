import type { ID } from "@/shared/types/common";
import type {
  Bill,
  BillInput,
  BillPaymentInput,
  BillPaymentResult,
  BillStatus,
  BillUndoResult,
} from "../types/bill.types";

/** Contract every bill implementation (HTTP, mock) must satisfy. Always the signed-in user's data. */
export interface BillService {
  list(signal?: AbortSignal): Promise<Bill[]>;
  create(input: BillInput): Promise<Bill>;
  update(id: ID, input: BillInput): Promise<Bill>;
  setStatus(id: ID, status: BillStatus): Promise<Bill>;
  remove(id: ID): Promise<void>;
  /** Records an expense of what the next bill came to and moves on to the following one. */
  pay(id: ID, input: BillPaymentInput): Promise<BillPaymentResult>;
  /** Moves on to the following bill without recording anything. */
  skip(id: ID): Promise<Bill>;
  /** Steps back one bill (undoes the last pay, deleting its expense, or skip). */
  undo(id: ID): Promise<BillUndoResult>;
}
