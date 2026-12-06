import { useState } from 'react';
import { Outlet } from 'react-router';
import Box from '@mui/material/Box';
import Toolbar from '@mui/material/Toolbar';
import { Header } from './Header';
import { IosInstallBanner } from './IosInstallBanner';
import { Sidebar } from './Sidebar';
import type { NavSection } from './types';

interface AppShellProps {
  nav: NavSection[];
  /** Small label next to the app name, e.g. "Admin". */
  badge?: string;
}

/** Shared frame (app bar + sidebar + content). Each area passes its own navigation. */
export function AppShell({ nav, badge }: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <Header badge={badge} onMenuClick={() => setMobileOpen(true)} />
      <Sidebar nav={nav} mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
      <Box component="main" sx={{ flexGrow: 1, minWidth: 0, p: { xs: 2, md: 3 } }}>
        <Toolbar /> {/* spacer under the fixed AppBar */}
        <Outlet />
      </Box>
      <IosInstallBanner />
    </Box>
  );
}
