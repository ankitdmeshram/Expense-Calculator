import { Link as RouterLink, useNavigate } from 'react-router';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import { paths } from '@/app/router/paths';
import { RegisterForm } from '@/features/auth';

export default function RegisterPage() {
  const navigate = useNavigate();

  return (
    <Card>
      <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
        <Typography variant="h5" component="h1" gutterBottom>
          Create your account
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Start tracking where your money goes.
        </Typography>
        <RegisterForm onSuccess={() => navigate(paths.dashboard, { replace: true })} />
        <Typography variant="body2" sx={{ mt: 3, textAlign: 'center' }}>
          Already have an account?{' '}
          <Link component={RouterLink} to={paths.login}>
            Sign in
          </Link>
        </Typography>
      </CardContent>
    </Card>
  );
}
