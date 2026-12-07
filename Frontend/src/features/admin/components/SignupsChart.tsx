import { useMemo } from 'react';
import { EChart, useChartTheme, type EChartsOption } from '@/shared/components/EChart';
import type { AdminOverview } from '../types/admin.types';

const shortDate = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', timeZone: 'UTC' });
const label = (isoDay: string) => shortDate.format(new Date(`${isoDay}T00:00:00Z`));
const plural = (n: number) => `${n} ${n === 1 ? 'sign-up' : 'sign-ups'}`;

interface SignupsChartProps {
  weeks: AdminOverview['signupsByWeek'];
  height: number;
}

/** New accounts per week: one series, so no legend; the card title names it. */
export function SignupsChart({ weeks, height }: SignupsChartProps) {
  const theme = useChartTheme();

  const option = useMemo<EChartsOption>(
    () => ({
      grid: { left: 4, right: 8, top: 12, bottom: 4, outerBoundsMode: 'same', outerBoundsContain: 'axisLabel' },
      xAxis: {
        type: 'category',
        data: weeks.map((w) => label(w.weekStart)),
        axisTick: { show: false },
        axisLine: { lineStyle: { color: theme.divider } },
        axisLabel: { color: theme.textSecondary, hideOverlap: true },
      },
      yAxis: {
        type: 'value',
        minInterval: 1, // whole people only
        splitNumber: 4,
        axisLabel: { color: theme.textSecondary },
        splitLine: { lineStyle: { color: theme.divider, type: 'dashed' } },
      },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (params: { dataIndex: number }[]) => {
          const week = weeks[params[0]?.dataIndex ?? 0];
          return week ? `Week of ${label(week.weekStart)}<br/><b>${plural(week.count)}</b>` : '';
        },
      },
      series: [
        {
          type: 'bar',
          name: 'Sign-ups',
          data: weeks.map((w) => w.count),
          barMaxWidth: 28,
          itemStyle: { color: theme.primary, borderRadius: [4, 4, 0, 0] },
        },
      ],
    }),
    [weeks, theme],
  );

  const total = weeks.reduce((sum, w) => sum + w.count, 0);
  return (
    <EChart
      option={option}
      height={height}
      ariaLabel={`New accounts per week over the last ${weeks.length} weeks: ${plural(total)} in total`}
    />
  );
}
