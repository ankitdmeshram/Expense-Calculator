import type { ReactNode } from 'react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

interface ChartCardProps {
  title: string;
  subtitle?: string;
  /** Body height, kept the same while loading or empty so the layout doesn't jump. */
  height: number;
  /** First load: no data yet. */
  loading?: boolean;
  /** Shown instead of the chart when there's nothing to draw. */
  emptyText?: string | null;
  action?: ReactNode;
  /**
   * Let the chart grow to fill the card when the card is stretched taller than `height` (e.g. to match the card
   * beside it in the row), instead of leaving empty space under it. The child must be a single chart.
   */
  fill?: boolean;
  children: ReactNode;
}

/** A dashboard panel: title, then a chart (or a skeleton / an empty message of the same size). */
export function ChartCard({ title, subtitle, height, loading, emptyText, action, fill, children }: ChartCardProps) {
  return (
    <Card sx={{ height: '100%', p: { xs: 2, sm: 2.5 }, display: 'flex', flexDirection: 'column' }}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start', mb: 1.5, gap: 1 }}>
        <Box>
          <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 600 }}>
            {title}
          </Typography>
          {subtitle && (
            <Typography variant="body2" color="text.secondary">
              {subtitle}
            </Typography>
          )}
        </Box>
        {action}
      </Stack>
      {loading ? (
        <Skeleton variant="rounded" height={height} />
      ) : emptyText ? (
        <Stack sx={{ height, alignItems: 'center', justifyContent: 'center' }}>
          <Typography variant="body2" color="text.secondary">
            {emptyText}
          </Typography>
        </Stack>
      ) : fill ? (
        <Box sx={{ flex: 1, minHeight: height, display: 'flex', flexDirection: 'column', '& > *': { flex: 1 } }}>
          {children}
        </Box>
      ) : (
        children
      )}
    </Card>
  );
}
