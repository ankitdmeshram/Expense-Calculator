import { useEffect, useState } from 'react';
import type { UserRole } from '@/features/auth';
import type { Paginated } from '@/shared/types/common';
import { getErrorMessage } from '@/shared/utils/getErrorMessage';
import { adminService } from '../services/adminService';
import type { AdminUser } from '../types/admin.types';

interface Result {
  key: string;
  data?: Paginated<AdminUser>;
  error?: string;
}

/**
 * Loads a page of users and reloads when the filters change or `refetch()` is called.
 * The previous page stays visible while the next one loads (no flicker).
 */
export function useAdminUsers(page: number, pageSize: number, search: string, role: UserRole | '') {
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const key = JSON.stringify([page, pageSize, search, role, version]);

  useEffect(() => {
    const controller = new AbortController();
    adminService
      .listUsers({ page, pageSize, search: search || undefined, role: role || undefined }, controller.signal)
      .then(
        (data) => setResult({ key, data }),
        (error: unknown) => {
          if (!controller.signal.aborted) setResult((prev) => ({ key, data: prev?.data, error: getErrorMessage(error) }));
        },
      );
    return () => controller.abort();
  }, [key, page, pageSize, search, role]);

  return {
    data: result?.data,
    error: result?.key === key ? result.error : undefined,
    loading: result?.key !== key,
    refetch: () => setVersion((v) => v + 1),
  };
}
