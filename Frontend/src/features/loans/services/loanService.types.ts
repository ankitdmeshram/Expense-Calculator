import type { ID } from '@/shared/types/common';
import type { EmiPaymentInput, EmiPaymentResult, EmiUndoResult, Loan, LoanInput } from '../types/loan.types';

/** Contract every loan implementation (HTTP, mock) must satisfy. Always the signed-in user's data. */
export interface LoanService {
  list(signal?: AbortSignal): Promise<Loan[]>;
  create(input: LoanInput): Promise<Loan>;
  update(id: ID, input: LoanInput): Promise<Loan>;
  remove(id: ID): Promise<void>;
  /** Records an expense for the next EMI and moves on to the following one. */
  pay(id: ID, input: EmiPaymentInput): Promise<EmiPaymentResult>;
  /** Steps back one EMI, deleting the expense that paid it. */
  undo(id: ID): Promise<EmiUndoResult>;
}
