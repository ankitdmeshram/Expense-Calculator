import { useEffect, useRef, useState } from 'react';
import { getErrorMessage } from '@/shared/utils/getErrorMessage';

interface Result<T> {
  key: string;
  data?: T;
  error?: string;
}

/**
 * Loads data and reloads whenever `key` changes or `refetch()` is called.
 * - Stale requests are aborted, so results never arrive out of order.
 * - The previous data stays visible while the next load runs (no flicker).
 *
 *   const { data, loading, error, refetch } = useQuery(`expenses:${page}`, (signal) => api.list(page, signal));
 */
export function useQuery<T>(key: string, fetcher: (signal: AbortSignal) => Promise<T>) {
  const fetcherRef = useRef(fetcher);
  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  const [version, setVersion] = useState(0);
  const [result, setResult] = useState<Result<T> | null>(null);
  const fullKey = `${key}#${version}`;

  useEffect(() => {
    const controller = new AbortController();
    fetcherRef.current(controller.signal).then(
      (data) => setResult({ key: fullKey, data }),
      (error: unknown) => {
        if (!controller.signal.aborted) {
          setResult((prev) => ({ key: fullKey, data: prev?.data, error: getErrorMessage(error) }));
        }
      },
    );
    return () => controller.abort();
  }, [fullKey]);

  return {
    data: result?.data,
    error: result?.key === fullKey ? result.error : undefined,
    loading: result?.key !== fullKey,
    refetch: () => setVersion((v) => v + 1),
  };
}
