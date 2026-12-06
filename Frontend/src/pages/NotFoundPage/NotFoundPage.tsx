import { Link } from 'react-router';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { paths } from '@/app/router/paths';

export default function NotFoundPage() {
  return (
    <Stack spacing={2} sx={{ alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
      <Typography variant="h3">404</Typography>
      <Typography color="text.secondary">This page doesn’t exist.</Typography>
      <Button variant="contained" component={Link} to={paths.dashboard}>
        Go to dashboard
      </Button>
    </Stack>
  );
}
