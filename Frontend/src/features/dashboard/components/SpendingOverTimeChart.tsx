import { useMemo } from 'react';
import { EChart, useChartTheme, type EChartsOption } from '@/shared/components/EChart';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import type { SpendingSummary } from '../types/summary.types';
import { periodLabel, periodLabelLong } from '../utils/labels';
import { countLabel, moneyAxes, tightGrid } from './chartBase';

/** Bars per day (short ranges) or per month (long ranges). */
export function SpendingOverTimeChart({ summary, height }: { summary: SpendingSummary; height: number }) {
  const theme = useChartTheme();
  const { overTime, granularity } = summary;

  const option = useMemo<EChartsOption>(
    () => ({
      grid: tightGrid,
      ...moneyAxes(
        theme,
        overTime.map((p) => periodLabel(p.period, granularity)),
      ),
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (params: { dataIndex: number }[]) => {
          const point = overTime[params[0]?.dataIndex ?? 0];
          if (!point) return '';
          return `${periodLabelLong(point.period, granularity)}<br/><b>${formatCurrency(point.amount)}</b> · ${countLabel(point.count)}`;
        },
      },
      series: [
        {
          type: 'bar',
          name: 'Spent',
          data: overTime.map((p) => p.amount),
          barMaxWidth: 32,
          itemStyle: { color: theme.primary, borderRadius: [4, 4, 0, 0] },
        },
      ],
    }),
    [overTime, granularity, theme],
  );

  return (
    <EChart
      option={option}
      height={height}
      ariaLabel={`Spending per ${granularity} from ${summary.from} to ${summary.to}`}
    />
  );
}
