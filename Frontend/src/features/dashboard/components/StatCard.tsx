import type { ReactNode } from 'react';
import Avatar from '@mui/material/Avatar';
import Card from '@mui/material/Card';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

interface StatCardProps {
  label: string;
  /** null while loading. */
  value: ReactNode | null;
  /** Small line under the value (e.g. a comparison). */
  footer?: ReactNode;
  icon: ReactNode;
}

/** One headline number. */
export function StatCard({ label, value, footer, icon }: StatCardProps) {
  return (
    <Card sx={{ p: 2.5, height: '100%' }}>
      <Stack direction="row" spacing={2} sx={{ alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <Stack spacing={0.5} sx={{ minWidth: 0 }}>
          <Typography variant="body2" color="text.secondary">
            {label}
          </Typography>
          <Typography variant="h5" component="p" sx={{ fontWeight: 700 }} noWrap>
            {value ?? <Skeleton width={120} />}
          </Typography>
          <Typography variant="caption" color="text.secondary" component="div" sx={{ minHeight: 24 }}>
            {value === null ? <Skeleton width={90} /> : footer}
          </Typography>
        </Stack>
        <Avatar sx={{ bgcolor: 'action.hover', color: 'primary.main' }}>{icon}</Avatar>
      </Stack>
    </Card>
  );
}
