import { useMemo } from 'react';
import { useTheme } from '@mui/material/styles';
import { useResolvedPalette } from '@/shared/hooks/useResolvedPalette';

/** Real colour values for the active light/dark mode (a canvas can't read CSS variables). */
export function useChartTheme() {
  const theme = useTheme();
  const { scheme, palette } = useResolvedPalette();
  const fontFamily = String(theme.typography.fontFamily);

  // Same object until a colour really changes, so charts don't redraw on every render.
  return useMemo(
    () => ({
      scheme,
      fontFamily,
      text: palette.text.primary,
      textSecondary: palette.text.secondary,
      divider: palette.divider,
      paper: palette.background.paper,
      primary: palette.primary.main,
    }),
    [scheme, fontFamily, palette],
  );
}

export type ChartTheme = ReturnType<typeof useChartTheme>;
