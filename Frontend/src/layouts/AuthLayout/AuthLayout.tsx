import { Outlet } from 'react-router';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import AccountBalanceWalletOutlined from '@mui/icons-material/AccountBalanceWalletOutlined';
import { env } from '@/config/env';

/** Centered frame for login/register — no sidebar or app bar. */
export function AuthLayout() {
  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        p: 2,
        bgcolor: 'background.default',
      }}
    >
      <Stack spacing={3} sx={{ width: '100%', maxWidth: 420 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'center' }}>
          <AccountBalanceWalletOutlined color="primary" fontSize="large" />
          <Typography variant="h5" component="span">
            {env.appName}
          </Typography>
        </Stack>
        <Outlet />
      </Stack>
    </Box>
  );
}
