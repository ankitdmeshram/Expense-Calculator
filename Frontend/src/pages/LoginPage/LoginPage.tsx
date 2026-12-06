import { Link as RouterLink, useLocation, useNavigate, type Location } from 'react-router';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import { paths } from '@/app/router/paths';
import { LoginForm } from '@/features/auth';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  // RequireAuth stores the page the user was trying to open.
  const from = (location.state as { from?: Location } | null)?.from?.pathname ?? paths.dashboard;

  return (
    <Card>
      <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
        <Typography variant="h5" component="h1" gutterBottom>
          Welcome back
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Sign in to track and analyze your expenses.
        </Typography>
        <LoginForm onSuccess={() => navigate(from, { replace: true })} />
        <Typography variant="body2" sx={{ mt: 3, textAlign: 'center' }}>
          Don’t have an account?{' '}
          <Link component={RouterLink} to={paths.register} state={location.state}>
            Create one
          </Link>
        </Typography>
      </CardContent>
    </Card>
  );
}
