import { httpClient } from '@/services/http/httpClient';
import type { PaymentResult, Subscription, UndoResult } from '../types/subscription.types';
import type { SubscriptionService } from './subscriptionService.types';

const one = (id: string) => `/subscriptions/${encodeURIComponent(id)}`;

export const httpSubscriptionService: SubscriptionService = {
  list: (signal) => httpClient.get<Subscription[]>('/subscriptions', { signal }),
  create: (input) => httpClient.post<Subscription>('/subscriptions', input),
  update: (id, input) => httpClient.put<Subscription>(one(id), input),
  setStatus: (id, status) => httpClient.patch<Subscription>(`${one(id)}/status`, { status }),
  remove: (id) => httpClient.delete<void>(one(id)),
  pay: (id, input) => httpClient.post<PaymentResult>(`${one(id)}/pay`, input),
  skip: (id) => httpClient.post<Subscription>(`${one(id)}/skip`),
  undo: (id) => httpClient.post<UndoResult>(`${one(id)}/undo`),
};
