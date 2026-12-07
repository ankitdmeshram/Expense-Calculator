import type { ReactNode } from 'react';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

interface SummaryCardProps {
  label: string;
  value: ReactNode;
  footer?: ReactNode;
  icon: ReactNode;
  /** Red value and icon, for something that needs attention (e.g. overdue bills). */
  tone?: 'error';
}

/** A headline number at the top of a page, with an icon like the dashboard's cards. */
export function SummaryCard({ label, value, footer, icon, tone }: SummaryCardProps) {
  return (
    <Card sx={{ p: { xs: 2, sm: 2.5 }, height: '100%' }}>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="body2" color="text.secondary" noWrap>
            {label}
          </Typography>
          <Typography
            variant="h5"
            component="p"
            noWrap
            color={tone === 'error' ? 'error.main' : undefined}
            sx={{ fontWeight: 700, my: 0.5, fontSize: { xs: '1.15rem', sm: undefined } }}
          >
            {value}
          </Typography>
          <Typography variant="caption" color="text.secondary" component="div" noWrap>
            {footer}
          </Typography>
        </Box>
        <Avatar
          sx={{
            display: { xs: 'none', sm: 'flex' },
            bgcolor: tone === 'error' ? 'error.main' : 'action.hover',
            color: tone === 'error' ? 'error.contrastText' : 'primary.main',
            width: 40,
            height: 40,
          }}
        >
          {icon}
        </Avatar>
      </Stack>
    </Card>
  );
}
