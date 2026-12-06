import type { ChartTheme } from '@/shared/components/EChart';
import { formatCompactCurrency } from '@/shared/utils/formatCurrency';

/** Grid that keeps axis labels inside the chart (ECharts 6 replacement for `containLabel`). */
export const tightGrid = {
  left: 4,
  right: 8,
  top: 12,
  bottom: 4,
  outerBoundsMode: 'same',
  outerBoundsContain: 'axisLabel',
} as const;

/** Category x-axis + money y-axis, styled for the current light/dark mode. */
export const moneyAxes = (theme: ChartTheme, categories: string[]) => ({
  xAxis: {
    type: 'category',
    data: categories,
    axisTick: { show: false },
    axisLine: { lineStyle: { color: theme.divider } },
    axisLabel: { color: theme.textSecondary, hideOverlap: true },
  },
  yAxis: {
    type: 'value',
    splitNumber: 4, // ~4 gridlines: readable on short phone charts too
    axisLabel: { color: theme.textSecondary, formatter: (v: number) => formatCompactCurrency(v) },
    splitLine: { lineStyle: { color: theme.divider, type: 'dashed' } },
  },
});

export const countLabel = (count: number) => `${count} ${count === 1 ? 'expense' : 'expenses'}`;
