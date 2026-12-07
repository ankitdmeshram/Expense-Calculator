import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import EditNoteOutlined from '@mui/icons-material/EditNoteOutlined';
import GroupOutlined from '@mui/icons-material/GroupOutlined';
import PersonAddAltOutlined from '@mui/icons-material/PersonAddAltOutlined';
import TrendingUpOutlined from '@mui/icons-material/TrendingUpOutlined';
import { paths } from '@/app/router/paths';
import { SummaryCard } from '@/shared/components/SummaryCard';
import { useAdminOverview } from '../hooks/useAdminOverview';
import { useAuditLog } from '../hooks/useAuditLog';
import type { Trend } from '../types/admin.types';
import { describeAction } from '../utils/auditLabels';
import { SignupsChart } from './SignupsChart';

const CHART_HEIGHT = 260;
const RECENT_ACTIONS = 6;

const number = new Intl.NumberFormat();
const when = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

/** "+3 vs previous 30 days": the change is in words, not only in colour. */
function trendText({ current, previous }: Trend) {
  const diff = current - previous;
  if (diff === 0) return 'Same as previous 30 days';
  return `${diff > 0 ? '+' : '−'}${number.format(Math.abs(diff))} vs previous 30 days`;
}

/** Card with a title row, used for the chart and the recent-actions list. */
function Panel({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <Card sx={{ height: '100%', p: { xs: 2, sm: 2.5 }, display: 'flex', flexDirection: 'column' }}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1.5, gap: 1 }}>
        <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 600 }}>
          {title}
        </Typography>
        {action}
      </Stack>
      {children}
    </Card>
  );
}

/** Admin landing page: user counts, activity in the last 30 days, sign-ups per week, latest admin actions. */
export function AdminDashboardView() {
  const { data, error, loading, refetch } = useAdminOverview();
  const audit = useAuditLog(1, RECENT_ACTIONS);
  const value = (n: number | undefined) => (n === undefined ? <Skeleton width={56} /> : number.format(n));

  return (
    <Stack spacing={{ xs: 1.5, sm: 2.5 }}>
      {error && (
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={refetch}>
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      <Grid container spacing={{ xs: 1.5, sm: 2.5 }}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <SummaryCard
            label="Total users"
            value={value(data?.users.total)}
            footer={
              data && (
                <>
                  {number.format(data.users.admins)} {data.users.admins === 1 ? 'admin' : 'admins'} ·{' '}
                  <Box
                    component={RouterLink}
                    to={`${paths.adminUsers}?status=disabled`}
                    sx={{ color: 'inherit', textDecorationColor: 'inherit' }}
                  >
                    {number.format(data.users.disabled)} disabled
                  </Box>
                </>
              )
            }
            icon={<GroupOutlined />}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <SummaryCard
            label="New users · 30 days"
            value={value(data?.newUsers.current)}
            footer={data && trendText(data.newUsers)}
            icon={<PersonAddAltOutlined />}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <SummaryCard
            label="Active users · 30 days"
            value={value(data?.activeUsers.current)}
            footer={data && trendText(data.activeUsers)}
            icon={<TrendingUpOutlined />}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <SummaryCard
            label="Entries recorded · 30 days"
            value={value(data?.entries.current)}
            footer={data && trendText(data.entries)}
            icon={<EditNoteOutlined />}
          />
        </Grid>
      </Grid>

      <Grid container spacing={{ xs: 1.5, sm: 2.5 }}>
        <Grid size={{ xs: 12, md: 8 }}>
          <Panel title="Sign-ups per week">
            {data ? (
              data.signupsByWeek.some((w) => w.count > 0) ? (
                <SignupsChart weeks={data.signupsByWeek} height={CHART_HEIGHT} />
              ) : (
                <Stack sx={{ height: CHART_HEIGHT, alignItems: 'center', justifyContent: 'center' }}>
                  <Typography variant="body2" color="text.secondary">
                    No sign-ups in the last 12 weeks.
                  </Typography>
                </Stack>
              )
            ) : (
              <Skeleton variant="rounded" height={CHART_HEIGHT} sx={{ visibility: loading ? 'visible' : 'hidden' }} />
            )}
          </Panel>
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Panel
            title="Recent admin actions"
            action={
              <Button component={RouterLink} to={paths.adminAuditLog} size="small">
                View all
              </Button>
            }
          >
            {audit.error ? (
              <Typography variant="body2" color="text.secondary">
                Couldn’t load admin actions.
              </Typography>
            ) : !audit.data ? (
              <Stack spacing={1}>
                {Array.from({ length: 4 }, (_, i) => (
                  <Skeleton key={i} height={40} />
                ))}
              </Stack>
            ) : audit.data.items.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                No admin actions yet.
              </Typography>
            ) : (
              <List dense disablePadding>
                {audit.data.items.map((entry) => (
                  <ListItem key={entry.id} disableGutters divider>
                    <ListItemText
                      primary={`${describeAction(entry)}: ${entry.targetEmail ?? '—'}`}
                      secondary={`${entry.actorEmail} · ${when.format(new Date(entry.createdAt))}`}
                      slotProps={{ primary: { noWrap: true }, secondary: { noWrap: true } }}
                    />
                  </ListItem>
                ))}
              </List>
            )}
          </Panel>
        </Grid>
      </Grid>
    </Stack>
  );
}
