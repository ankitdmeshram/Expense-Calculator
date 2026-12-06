import { NavLink } from 'react-router';
import Box from '@mui/material/Box';
import Drawer from '@mui/material/Drawer';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import { env } from '@/config/env';
import { SIDEBAR_WIDTH } from '@/shared/constants/app';
import ListSubheader from '@mui/material/ListSubheader';
import type { NavSection } from './types';

interface SidebarProps {
  nav: NavSection[];
  mobileOpen: boolean;
  onClose: () => void;
}

export function Sidebar({ nav, mobileOpen, onClose }: SidebarProps) {
  const content = (
    <>
      <Toolbar>
        <Typography variant="h6" noWrap>
          {env.appName}
        </Typography>
      </Toolbar>
      {nav.map((section) => (
        <List
          key={section.title ?? 'main'}
          sx={{ px: 1 }}
          subheader={
            section.title ? (
              <ListSubheader disableSticky sx={{ bgcolor: 'transparent', lineHeight: 2.5 }}>
                {section.title}
              </ListSubheader>
            ) : undefined
          }
        >
          {section.items.map(({ label, path, icon: Icon }) => (
            <ListItemButton
              key={path}
              component={NavLink}
              to={path}
              end
              onClick={onClose}
              sx={{ borderRadius: 1, mb: 0.5, '&.active': { bgcolor: 'action.selected' } }}
            >
              <ListItemIcon>
                <Icon />
              </ListItemIcon>
              <ListItemText primary={label} />
            </ListItemButton>
          ))}
        </List>
      ))}
    </>
  );

  const paperSx = { width: SIDEBAR_WIDTH, boxSizing: 'border-box' } as const;

  return (
    <Box component="nav" sx={{ width: { md: SIDEBAR_WIDTH }, flexShrink: { md: 0 } }}>
      {/* Mobile: temporary drawer */}
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={onClose}
        sx={{ display: { xs: 'block', md: 'none' }, '& .MuiDrawer-paper': paperSx }}
      >
        {content}
      </Drawer>
      {/* Desktop: permanent drawer */}
      <Drawer
        variant="permanent"
        open
        sx={{ display: { xs: 'none', md: 'block' }, '& .MuiDrawer-paper': paperSx }}
      >
        {content}
      </Drawer>
    </Box>
  );
}
