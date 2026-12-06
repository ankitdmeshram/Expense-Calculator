import { useMemo } from 'react';
import { alpha } from '@mui/material/styles';
import { EChart, useChartTheme, type EChartsOption } from '@/shared/components/EChart';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import type { SpendingSummary } from '../types/summary.types';
import { WEEKDAY_LABELS } from '../utils/labels';
import { countLabel, moneyAxes, tightGrid } from './chartBase';

const WEEKDAY_NAMES = ['Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays', 'Sundays'];

/** Spending per day of the week; the biggest day stands out. */
export function WeekdayChart({ summary, height }: { summary: SpendingSummary; height: number }) {
  const theme = useChartTheme();
  const { byWeekday } = summary;

  const option = useMemo<EChartsOption>(() => {
    const max = Math.max(...byWeekday.map((d) => d.amount));
    return {
      grid: tightGrid,
      ...moneyAxes(theme, WEEKDAY_LABELS),
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (params: { dataIndex: number }[]) => {
          const i = params[0]?.dataIndex ?? 0;
          const day = byWeekday[i];
          return day ? `${WEEKDAY_NAMES[i]}<br/><b>${formatCurrency(day.amount)}</b> · ${countLabel(day.count)}` : '';
        },
      },
      series: [
        {
          type: 'bar',
          barMaxWidth: 32,
          data: byWeekday.map((d) => ({
            value: d.amount,
            itemStyle: {
              color: d.amount === max && max > 0 ? theme.primary : alpha(theme.primary, 0.35),
              borderRadius: [4, 4, 0, 0],
            },
          })),
        },
      ],
    };
  }, [byWeekday, theme]);

  return <EChart option={option} height={height} ariaLabel="Spending by day of the week" />;
}
