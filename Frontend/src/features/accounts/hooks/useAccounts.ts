import { useState } from 'react';
import { useQuery } from '@/shared/hooks/useQuery';
import { todayISO } from '@/shared/utils/dates';
import { accountService } from '../services/accountService';

/** All the signed-in user's accounts (archived ones last) with today's live balances; reloads on `refetch()`. */
export function useAccounts() {
  const [today] = useState(todayISO);
  return useQuery(`accounts:${today}`, (signal) => accountService.list(today, signal));
}
