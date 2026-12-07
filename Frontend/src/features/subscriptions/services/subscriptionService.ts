import { env } from '@/config/env';
import { httpSubscriptionService } from './httpSubscriptionService';
import { mockSubscriptionService } from './mockSubscriptionService';
import type { SubscriptionService } from './subscriptionService.types';

export const subscriptionService: SubscriptionService = env.useMockApi
  ? mockSubscriptionService
  : httpSubscriptionService;
