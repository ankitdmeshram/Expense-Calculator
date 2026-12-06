import type { ReactNode } from 'react';
import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider } from '@mui/material/styles';
import { AuthProvider } from '@/features/auth';
import { theme } from '@/theme';

/** Every app-wide provider (theme, auth, data cache, …) is composed here. */
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider theme={theme} defaultMode="system">
      <CssBaseline enableColorScheme />
      <AuthProvider>{children}</AuthProvider>
    </ThemeProvider>
  );
}
