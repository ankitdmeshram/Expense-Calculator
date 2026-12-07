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
  /**
   * Makes the chart clickable: called with the data index of the clicked slice (pie) or column
   * (bar/line charts: anywhere in the column counts, not just on the bar, so small bars are easy to tap).
   */
  onSelect?: (dataIndex: number) => void;
  sx?: BoxProps['sx'];
}

/**
 * A thin React wrapper around one ECharts instance:
 * - creates it once and disposes it on unmount,
 * - re-applies `option` when it changes (`notMerge`, so removed series really disappear),
 * - follows the container's size and the app's light/dark mode.
 * - reports clicks through `onSelect`.
 * Build `option` with useMemo so it only changes when the data does.
 */
export function EChart({ option, height = 300, ariaLabel, onSelect, sx }: EChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<echarts.ECharts | null>(null);
  const onSelectRef = useRef(onSelect);
  const theme = useChartTheme();

  useEffect(() => {
    onSelectRef.current = onSelect;
  });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const chart = echarts.init(el, null, { renderer: 'canvas' });
    chartRef.current = chart;

    // Pie slices: ECharts reports the clicked item.
    chart.on('click', (params) => {
      if (params.componentSubType === 'pie') onSelectRef.current?.(params.dataIndex);
    });
    // Axis charts: map the pointer to the column under it, so the whole column is a target.
    const zr = chart.getZr();
    const columnAt = (x: number, y: number): number | null => {
      if (!onSelectRef.current || !chart.containPixel('grid', [x, y])) return null;
      const [index] = chart.convertFromPixel({ seriesIndex: 0 }, [x, y]) as number[];
      return Number.isFinite(index) ? Math.round(index) : null;
    };
    zr.on('click', (e) => {
      const index = columnAt(e.offsetX, e.offsetY);
      if (index !== null) onSelectRef.current?.(index);
    });
    zr.on('mousemove', (e) => {
      if (columnAt(e.offsetX, e.offsetY) !== null) zr.setCursorStyle('pointer');
    });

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
          // On the page, not inside the chart: a card's overflow: hidden would clip it near the card's edges.
          appendTo: 'body',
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
