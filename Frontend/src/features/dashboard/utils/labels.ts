import { DEFAULT_LOCALE } from '@/shared/constants/app';
import type { Granularity } from '../types/summary.types';

const dayFormat = new Intl.DateTimeFormat(DEFAULT_LOCALE, { day: 'numeric', month: 'short' });
const monthFormat = new Intl.DateTimeFormat(DEFAULT_LOCALE, { month: 'short', year: '2-digit' });
const monthLongFormat = new Intl.DateTimeFormat(DEFAULT_LOCALE, { month: 'long', year: 'numeric' });

// Calendar dates are read as local midnight so they never show as the day before.
const asLocal = (period: string) => new Date(`${period.length === 7 ? `${period}-01` : period}T00:00:00`);

/** Axis label: "5 Dec" for a day, "Dec 26" for a month. */
export const periodLabel = (period: string, granularity: Granularity) =>
  (granularity === 'day' ? dayFormat : monthFormat).format(asLocal(period));

/** Tooltip label: "5 Dec" for a day, "December 2026" for a month. */
export const periodLabelLong = (period: string, granularity: Granularity) =>
  (granularity === 'day' ? dayFormat : monthLongFormat).format(asLocal(period));

export const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** Percent change from `previous` to `current`; null when there's nothing to compare with. */
export const percentChange = (current: number, previous: number) =>
  previous > 0 ? ((current - previous) / previous) * 100 : null;

export const formatPercent = (value: number, digits = 0) =>
  `${value.toLocaleString(DEFAULT_LOCALE, { maximumFractionDigits: digits })}%`;

/** A share (0–1) as a percent; tiny but non-zero shares read "<1%" instead of a misleading "0%". */
export const formatShare = (share: number) => (share > 0 && share < 0.005 ? '<1%' : formatPercent(share * 100));

/** ECharts tooltips are HTML: escape anything a user typed (e.g. category names). */
export const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
