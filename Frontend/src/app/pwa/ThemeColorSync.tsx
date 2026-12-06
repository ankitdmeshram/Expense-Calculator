import { useEffect } from 'react';
import { useResolvedPalette } from '@/shared/hooks/useResolvedPalette';

/**
 * Keeps the browser / phone status-bar colour (`<meta name="theme-color">`) equal to the app's
 * top bar, following the in-app light/dark toggle — not only the phone's own setting.
 * Renders nothing.
 */
export function ThemeColorSync() {
  const paper = useResolvedPalette().palette.background.paper; // the top bar's colour
  useEffect(() => {
    // index.html has one tag per system scheme; set both so whichever the browser picks matches.
    document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((meta) => {
      meta.content = paper;
    });
  }, [paper]);
  return null;
}
