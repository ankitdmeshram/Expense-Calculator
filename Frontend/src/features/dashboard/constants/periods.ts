import { CUSTOM_PERIOD_ID, PERIOD_PRESETS, rangeError } from '@/shared/components/PeriodSelect';
import type { DateRange } from '@/shared/types/common';

export const DEFAULT_PERIOD_ID = 'this-month';

export interface ResolvedPeriod {
  /** A preset id, or CUSTOM_PERIOD_ID. */
  id: string;
  range: DateRange;
}

/**
 * The dashboard period described by the URL (`?period=last-month`, or `?period=custom&from=…&to=…`).
 * Anything unknown or invalid (a typo, a hand-edited custom range) falls back to the default preset
 * instead of showing an error.
 */
export function resolvePeriod(params: URLSearchParams, today: Date): ResolvedPeriod {
  const id = params.get('period');
  if (id === CUSTOM_PERIOD_ID) {
    const range = { from: params.get('from') ?? '', to: params.get('to') ?? '' };
    if (!rangeError(range)) return { id, range };
  }
  const preset = PERIOD_PRESETS.find((p) => p.id === id) ?? PERIOD_PRESETS.find((p) => p.id === DEFAULT_PERIOD_ID)!;
  return { id: preset.id, range: preset.range(today) };
}
