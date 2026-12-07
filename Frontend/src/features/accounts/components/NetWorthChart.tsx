import { useMemo } from 'react';
import { EChart, useChartTheme, type EChartsOption } from '@/shared/components/EChart';
import { formatCompactCurrency, formatCurrency } from '@/shared/utils/formatCurrency';
import { formatDate } from '@/shared/utils/formatDate';
import type { NetWorthPoint } from '../types/account.types';

const monthLabel = (date: string, last: boolean) =>
  last ? 'Today' : new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });

interface NetWorthChartProps {
  history: NetWorthPoint[];
  height: number;
  /** Small version for a card: no axes, no grid. */
  compact?: boolean;
  /** One account's balances instead of net worth: the tooltip shows just the amount, called this. */
  label?: string;
}

/** Net worth at each month end (and today) as a line, with assets and liabilities in the tooltip. */
export function NetWorthChart({ history, height, compact, label }: NetWorthChartProps) {
  const theme = useChartTheme();

  const option = useMemo<EChartsOption>(
    () => ({
      grid: compact
        ? { left: 2, right: 2, top: 6, bottom: 2 }
        : { left: 4, right: 12, top: 12, bottom: 4, outerBoundsMode: 'same', outerBoundsContain: 'axisLabel' },
      xAxis: {
        type: 'category',
        show: !compact,
        boundaryGap: false,
        data: history.map((p, i) => monthLabel(p.date, i === history.length - 1)),
        axisTick: { show: false },
        axisLine: { lineStyle: { color: theme.divider } },
        axisLabel: { color: theme.textSecondary, hideOverlap: true },
      },
      yAxis: {
        type: 'value',
        show: !compact,
        scale: true, // net worth rarely starts near 0: show the change, not the whole height
        splitNumber: 4,
        axisLabel: { color: theme.textSecondary, formatter: (v: number) => formatCompactCurrency(v) },
        splitLine: { lineStyle: { color: theme.divider, type: 'dashed' } },
      },
      tooltip: {
        trigger: 'axis',
        formatter: (params: { dataIndex: number }[]) => {
          const p = history[params[0]?.dataIndex ?? 0];
          if (!p) return '';
          if (label) return `${formatDate(p.date)}<br/><b>${formatCurrency(p.netWorth)}</b> ${label}`;
          return (
            `${formatDate(p.date)}<br/><b>${formatCurrency(p.netWorth)}</b> net worth<br/>` +
            `${formatCurrency(p.assets)} owned · ${formatCurrency(p.liabilities)} owed`
          );
        },
      },
      series: [
        {
          type: 'line',
          name: 'Net worth',
          data: history.map((p) => p.netWorth),
          smooth: 0.3,
          symbol: 'circle',
          symbolSize: compact ? 0 : 6,
          showSymbol: !compact,
          lineStyle: { width: 2.5, color: theme.primary },
          itemStyle: { color: theme.primary },
          areaStyle: {
            origin: 'start', // down to the bottom of the chart, also when net worth is negative
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: `${theme.primary}55` },
                { offset: 1, color: `${theme.primary}00` },
              ],
            },
          },
        },
      ],
    }),
    [history, theme, compact, label],
  );

  return (
    <EChart option={option} height={height} ariaLabel={label ? `Its ${label} over time` : 'Net worth over time'} />
  );
}
