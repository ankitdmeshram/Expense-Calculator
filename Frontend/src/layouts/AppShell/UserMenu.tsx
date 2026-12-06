import { useState } from 'react';
import Avatar from '@mui/material/Avatar';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import InstallMobileOutlined from '@mui/icons-material/InstallMobileOutlined';
import Logout from '@mui/icons-material/Logout';
import { Link } from 'react-router';
import { env } from '@/config/env';
import { useAuth } from '@/features/auth';
import { IosInstallDialog } from '@/shared/components/IosInstallDialog';
import { useInstallPrompt } from '@/services/pwa/installPrompt';
import { useAdminSwitch } from './useAdminSwitch';

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('');

export function UserMenu() {
  const { user, logout } = useAuth();
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const admin = useAdminSwitch();
  const { canInstall, needsManualInstall, install } = useInstallPrompt();
  const [iosHelpOpen, setIosHelpOpen] = useState(false);

  if (!user) return null;

  return (
    <>
      <IconButton onClick={(e) => setAnchorEl(e.currentTarget)} aria-label="Account menu" sx={{ ml: 1 }}>
        <Avatar sx={{ width: 32, height: 32, bgcolor: 'primary.main', fontSize: 14 }}>{initials(user.name)}</Avatar>
      </IconButton>
      <Menu
        anchorEl={anchorEl}
        open={!!anchorEl}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Box sx={{ px: 2, py: 1 }}>
          <Typography variant="subtitle2">{user.name}</Typography>
          <Typography variant="body2" color="text.secondary">
            {user.email}
          </Typography>
        </Box>
        <Divider />
        {/* Same link as the top-bar Admin button; admins only. */}
        {admin && (
          <MenuItem component={Link} to={admin.to} onClick={() => setAnchorEl(null)}>
            <ListItemIcon>
              <admin.icon fontSize="small" />
            </ListItemIcon>
            {admin.inAdmin ? admin.label : 'Admin panel'}
          </MenuItem>
        )}
        {/* Chrome/Edge/Android: the browser's install dialog. iPhone/iPad: the Add to Home Screen steps.
            Hidden once installed. */}
        {(canInstall || needsManualInstall) && (
          <MenuItem
            onClick={() => {
              setAnchorEl(null);
              if (canInstall) void install();
              else setIosHelpOpen(true);
            }}
          >
            <ListItemIcon>
              <InstallMobileOutlined fontSize="small" />
            </ListItemIcon>
            Install app
          </MenuItem>
        )}
        <MenuItem
          onClick={() => {
            setAnchorEl(null);
            void logout();
          }}
        >
          <ListItemIcon>
            <Logout fontSize="small" />
          </ListItemIcon>
          Sign out
        </MenuItem>
      </Menu>
      <IosInstallDialog open={iosHelpOpen} onClose={() => setIosHelpOpen(false)} appName={env.appName} />
    </>
  );
}
