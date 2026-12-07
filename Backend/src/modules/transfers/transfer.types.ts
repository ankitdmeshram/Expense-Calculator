import type { PageParams } from '../../shared/types/pagination.js';
import type { AccountRef } from '../expenses/expense.types.js';

export interface TransferEntity {
  id: string;
  userId: string;
  from: AccountRef;
  to: AccountRef;
  amount: number;
  /** 'YYYY-MM-DD' */
  date: string;
  note: string | null;
  createdAt: Date;
}

export type PublicTransfer = Omit<TransferEntity, 'userId'>;

/** Every editable field (create and update). */
export interface TransferData {
  fromAccountId: string;
  toAccountId: string;
  amount: number;
  date: string;
  note: string | null;
}

export interface ListTransfersParams extends PageParams {
  /** Only those from or to this account. */
  accountId?: string;
  /** Calendar dates 'YYYY-MM-DD', both included. */
  from?: string;
  to?: string;
}

export const toPublicTransfer = ({ userId: _userId, ...t }: TransferEntity): PublicTransfer => t;
