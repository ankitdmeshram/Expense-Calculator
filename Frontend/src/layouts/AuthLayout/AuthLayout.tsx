import { Outlet } from 'react-router';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import { env } from '@/config/env';
import { Logo } from '@/shared/components/Logo';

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
        <Stack sx={{ alignItems: 'center' }}>
          <Logo name={env.appName} size={40} variant="h5" />
        </Stack>
        <Outlet />
      </Stack>
    </Box>
  );
}
