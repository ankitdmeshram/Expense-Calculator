import { useMemo } from 'react';
import { useColorScheme, useTheme, type Palette, type Theme } from '@mui/material/styles';

// With CSS variables on, the theme also carries each scheme's real palette (not in the public `Theme` type).
type ThemeWithSchemes = Theme & { colorSchemes?: Partial<Record<'light' | 'dark', { palette: Palette }>> };

/** Real colour values for the active light/dark mode (a canvas can't read CSS variables). */
export function useChartTheme() {
  const theme = useTheme() as ThemeWithSchemes;
  const { mode, systemMode } = useColorScheme();
  const scheme = (mode === 'system' ? systemMode : mode) ?? 'light';
  const palette = theme.colorSchemes?.[scheme]?.palette ?? theme.palette;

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
