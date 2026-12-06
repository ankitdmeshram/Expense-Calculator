import AppBar from '@mui/material/AppBar';
import IconButton from '@mui/material/IconButton';
import Toolbar from '@mui/material/Toolbar';
import Tooltip from '@mui/material/Tooltip';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import { useColorScheme } from '@mui/material/styles';
import MenuIcon from '@mui/icons-material/Menu';
import DarkModeOutlined from '@mui/icons-material/DarkModeOutlined';
import LightModeOutlined from '@mui/icons-material/LightModeOutlined';
import { SIDEBAR_WIDTH } from '@/shared/constants/app';
import { AdminButton } from './AdminButton';
import { UserMenu } from './UserMenu';

interface HeaderProps {
  onMenuClick: () => void;
  /** Area label shown at the left of the bar, e.g. "Admin". */
  badge?: string;
}

export function Header({ onMenuClick, badge }: HeaderProps) {
  const { mode, systemMode, setMode } = useColorScheme();
  const resolvedMode = mode === 'system' ? systemMode : mode;
  const isDark = resolvedMode === 'dark';

  return (
    <AppBar
      position="fixed"
      color="inherit"
      elevation={0}
      sx={{
        width: { md: `calc(100% - ${SIDEBAR_WIDTH}px)` },
        ml: { md: `${SIDEBAR_WIDTH}px` },
        borderBottom: 1,
        borderColor: 'divider',
      }}
    >
      <Toolbar>
        <IconButton edge="start" onClick={onMenuClick} sx={{ mr: 2, display: { md: 'none' } }} aria-label="Open menu">
          <MenuIcon />
        </IconButton>
        {badge && <Chip label={badge} size="small" color="secondary" />}
        <Box sx={{ flexGrow: 1 }} />
        <AdminButton />
        <Tooltip title={isDark ? 'Light mode' : 'Dark mode'}>
          <IconButton onClick={() => setMode(isDark ? 'light' : 'dark')} aria-label="Toggle color mode">
            {isDark ? <LightModeOutlined /> : <DarkModeOutlined />}
          </IconButton>
        </Tooltip>
        <UserMenu />
      </Toolbar>
    </AppBar>
  );
}
