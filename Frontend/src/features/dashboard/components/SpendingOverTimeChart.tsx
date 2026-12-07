import { useMemo } from 'react';
import { EChart, useChartTheme, type EChartsOption } from '@/shared/components/EChart';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import type { DateRange, SpendingSummary } from '../types/summary.types';
import { bucketRange } from '@/shared/utils/dateRange';
import { periodLabel, periodLabelLong } from '../utils/labels';
import { countLabel, moneyAxes, tightGrid } from './chartBase';

interface SpendingOverTimeChartProps {
  summary: SpendingSummary;
  height: number;
  /** Called with the dates of the clicked bar (a day, or a month cut to the period). */
  onSelectRange?: (range: DateRange) => void;
}

/** Bars per day (short ranges) or per month (long ranges). Click a bar to see its expenses. */
export function SpendingOverTimeChart({ summary, height, onSelectRange }: SpendingOverTimeChartProps) {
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
      onSelect={
        onSelectRange &&
        ((index) => {
          const point = overTime[index];
          if (point) onSelectRange(bucketRange(point.period, summary));
        })
      }
    />
  );
}
