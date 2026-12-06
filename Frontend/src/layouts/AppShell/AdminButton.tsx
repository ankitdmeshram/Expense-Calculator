import { Link } from 'react-router';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import { useAdminSwitch } from './useAdminSwitch';

/** Top-bar shortcut into (or out of) the admin area. Admins only; icon-only on phones. */
export function AdminButton() {
  const admin = useAdminSwitch();
  if (!admin) return null;
  const { to, label, icon: Icon } = admin;

  return (
    <>
      <Button
        component={Link}
        to={to}
        variant="outlined"
        size="small"
        color="secondary"
        startIcon={<Icon />}
        sx={{ display: { xs: 'none', sm: 'inline-flex' }, mr: 1 }}
      >
        {label}
      </Button>
      <Tooltip title={label}>
        <IconButton component={Link} to={to} color="secondary" aria-label={label} sx={{ display: { sm: 'none' } }}>
          <Icon />
        </IconButton>
      </Tooltip>
    </>
  );
}
