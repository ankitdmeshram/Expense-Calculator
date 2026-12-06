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
  /** The headline number: shown larger on phones, where it gets a full row. */
  hero?: boolean;
  /** Half the width on phones: the icon is dropped there so the number keeps the room. */
  halfOnPhone?: boolean;
}

/** One headline number. Compact on phones so two fit side by side. */
export function StatCard({ label, value, footer, icon, hero = false, halfOnPhone = false }: StatCardProps) {
  return (
    <Card sx={{ p: { xs: 2, sm: 2.5 }, height: '100%' }}>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <Stack spacing={0.5} sx={{ minWidth: 0 }}>
          <Typography variant="body2" color="text.secondary" noWrap>
            {label}
          </Typography>
          <Typography
            variant="h5"
            component="p"
            noWrap
            // Phones only; from "sm" up the theme's h5 size applies unchanged.
            sx={(theme) => ({
              fontWeight: 700,
              [theme.breakpoints.down('sm')]: { fontSize: hero ? '1.75rem' : '1.15rem' },
            })}
          >
            {value ?? <Skeleton width={hero ? 160 : 90} />}
          </Typography>
          <Typography variant="caption" color="text.secondary" component="div" sx={{ minHeight: { sm: 24 } }}>
            {value === null ? <Skeleton width={80} /> : footer}
          </Typography>
        </Stack>
        <Avatar
          sx={{
            display: { xs: halfOnPhone ? 'none' : 'flex', sm: 'flex' },
            bgcolor: 'action.hover',
            color: 'primary.main',
            width: { xs: 32, sm: 40 },
            height: { xs: 32, sm: 40 },
            '& svg': { fontSize: { xs: 18, sm: 24 } },
          }}
        >
          {icon}
        </Avatar>
      </Stack>
    </Card>
  );
}
