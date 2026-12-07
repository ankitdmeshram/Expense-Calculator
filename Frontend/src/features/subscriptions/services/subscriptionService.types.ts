import type { ID } from '@/shared/types/common';
import type {
  PaymentInput,
  PaymentResult,
  Subscription,
  SubscriptionInput,
  SubscriptionStatus,
  UndoResult,
} from '../types/subscription.types';

/** Contract every subscription implementation (HTTP, mock) must satisfy. Always the signed-in user's data. */
export interface SubscriptionService {
  list(signal?: AbortSignal): Promise<Subscription[]>;
  create(input: SubscriptionInput): Promise<Subscription>;
  update(id: ID, input: SubscriptionInput): Promise<Subscription>;
  setStatus(id: ID, status: SubscriptionStatus): Promise<Subscription>;
  remove(id: ID): Promise<void>;
  /** Records an expense for the next bill and moves on to the following one. */
  pay(id: ID, input: PaymentInput): Promise<PaymentResult>;
  /** Moves on to the following bill without recording anything. */
  skip(id: ID): Promise<Subscription>;
  /** Steps back one bill (undoes the last pay, deleting its expense, or skip). */
  undo(id: ID): Promise<UndoResult>;
}
