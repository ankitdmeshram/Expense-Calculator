import { useEffect, useRef } from 'react';
import Box, { type BoxProps } from '@mui/material/Box';
import { echarts, type EChartsOption } from './echarts';
import { useChartTheme } from './useChartTheme';

interface EChartProps {
  option: EChartsOption;
  /** CSS height; the width always follows the container. */
  height?: number | string;
  /** Accessible description of what the chart shows. */
  ariaLabel: string;
  sx?: BoxProps['sx'];
}

/**
 * A thin React wrapper around one ECharts instance:
 * - creates it once and disposes it on unmount,
 * - re-applies `option` when it changes (`notMerge`, so removed series really disappear),
 * - follows the container's size and the app's light/dark mode.
 * Build `option` with useMemo so it only changes when the data does.
 */
export function EChart({ option, height = 300, ariaLabel, sx }: EChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<echarts.ECharts | null>(null);
  const theme = useChartTheme();

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const chart = echarts.init(el, null, { renderer: 'canvas' });
    chartRef.current = chart;
    const observer = new ResizeObserver(() => chart.resize());
    observer.observe(el);
    return () => {
      observer.disconnect();
      chart.dispose();
      chartRef.current = null;
    };
  }, []);

  useEffect(() => {
    const { tooltip, ...rest } = option as EChartsOption & { tooltip?: Record<string, unknown> };
    chartRef.current?.setOption(
      {
        backgroundColor: 'transparent',
        textStyle: { fontFamily: theme.fontFamily, color: theme.textSecondary },
        aria: { enabled: true, label: { description: ariaLabel } },
        ...rest,
        // Themed tooltip look, plus whatever the chart sets (trigger, formatter, …).
        tooltip: {
          backgroundColor: theme.paper,
          borderColor: theme.divider,
          textStyle: { color: theme.text, fontFamily: theme.fontFamily },
          ...tooltip,
        },
      },
      { notMerge: true },
    );
  }, [option, theme, ariaLabel]);

  return <Box ref={containerRef} role="img" aria-label={ariaLabel} sx={{ width: '100%', height, ...sx }} />;
}
