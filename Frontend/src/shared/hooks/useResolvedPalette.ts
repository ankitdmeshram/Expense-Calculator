import { useColorScheme, useTheme, type Palette, type Theme } from '@mui/material/styles';

// With CSS variables on, the theme also carries each scheme's real palette (not in the public `Theme` type).
type ThemeWithSchemes = Theme & { colorSchemes?: Partial<Record<'light' | 'dark', { palette: Palette }>> };

/**
 * The palette of the mode actually on screen (in-app toggle, or the system setting when it's
 * "system"), with real colour values — for places that can't use CSS variables
 * (canvas charts, <meta name="theme-color">).
 */
export function useResolvedPalette(): { scheme: 'light' | 'dark'; palette: Palette } {
  const theme = useTheme() as ThemeWithSchemes;
  const { mode, systemMode } = useColorScheme();
  const scheme = (mode === 'system' ? systemMode : mode) ?? 'light';
  return { scheme, palette: theme.colorSchemes?.[scheme]?.palette ?? theme.palette };
}
