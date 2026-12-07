import { useState, type ReactNode } from 'react';
import Alert from '@mui/material/Alert';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import Grid from '@mui/material/Grid';
import LinearProgress from '@mui/material/LinearProgress';
import Skeleton from '@mui/material/Skeleton';
import Snackbar from '@mui/material/Snackbar';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import AddIcon from '@mui/icons-material/Add';
import AutorenewOutlined from '@mui/icons-material/AutorenewOutlined';
import CalendarMonthOutlined from '@mui/icons-material/CalendarMonthOutlined';
import ErrorOutline from '@mui/icons-material/ErrorOutlineOutlined';
import EventRepeatOutlined from '@mui/icons-material/EventRepeatOutlined';
import NotificationsNoneOutlined from '@mui/icons-material/NotificationsNoneOutlined';
import { CategoryAvatar, useCategories } from '@/features/categories';
import { PageHeader } from '@/shared/components/PageHeader';
import { todayISO } from '@/shared/utils/dates';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import { formatDate } from '@/shared/utils/formatDate';
import { getErrorMessage } from '@/shared/utils/getErrorMessage';
import { useBillActions } from '../hooks/useBillActions';
import { useSubscriptions } from '../hooks/useSubscriptions';
import { subscriptionService } from '../services/subscriptionService';
import type { Subscription } from '../types/subscription.types';
import { dueInfo, intervalLabel, perInterval, relativeDue } from '../utils/billing';
import { DeleteSubscriptionDialog } from './DeleteSubscriptionDialog';
import { SubscriptionFormDialog } from './SubscriptionFormDialog';
import { SubscriptionMenu } from './SubscriptionMenu';

/** A headline number at the top of the page, with an icon like the dashboard's cards. */
function Summary({
  label,
  value,
  footer,
  icon,
  tone,
}: {
  label: string;
  value: ReactNode;
  footer?: ReactNode;
  icon: ReactNode;
  tone?: 'error';
}) {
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

const TONE_COLOR = { overdue: 'error.main', soon: 'warning.main', later: 'text.secondary' } as const;

/**
 * One grid for the header and every row, so the columns line up. From "md" up: Subscription · Next bill ·
 * Amount · actions. Phones fold each row into two lines: name and amount, then the bill date and the actions.
 */
const ROW_GRID = {
  display: 'grid',
  alignItems: 'center',
  columnGap: 2,
  rowGap: 1,
  px: 2,
  gridTemplateColumns: { xs: 'minmax(0, 1fr) auto', md: 'minmax(0, 2.2fr) minmax(0, 1.3fr) minmax(0, 1fr) 172px' },
  gridTemplateAreas: { xs: '"name amount" "due actions"', md: '"name due amount actions"' },
} as const;

/** The Subscriptions screen: totals, active subscriptions with their next bill, then paused and cancelled ones. */
export function SubscriptionsView() {
  const { data, error, loading, refetch } = useSubscriptions();
  const { data: categories = [] } = useCategories();
  const [today] = useState(todayISO);
  const [editing, setEditing] = useState<Subscription | 'new' | null>(null);
  const [toDelete, setToDelete] = useState<Subscription | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const actions = useBillActions(refetch);

  const active = data?.filter((s) => s.status === 'active') ?? [];
  const inactive = data?.filter((s) => s.status !== 'active') ?? [];
  const perMonth = active.reduce((sum, s) => sum + s.monthlyCost, 0);
  const next = active[0]; // the list comes soonest bill first
  const overdue = active.filter((s) => s.nextDueDate < today);
  const overdueTotal = overdue.reduce((sum, s) => sum + s.amount, 0);
  const paused = inactive.filter((s) => s.status === 'paused').length;

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await subscriptionService.remove(toDelete.id);
      setNotice(`Deleted “${toDelete.name}”`);
      setToDelete(null);
      refetch();
    } catch (err) {
      setNotice(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const addButton = (
    <Button variant="contained" startIcon={<AddIcon />} onClick={() => setEditing('new')}>
      Add subscription
    </Button>
  );

  const header = (dueLabel: string) => (
    <Box
      sx={{
        ...ROW_GRID,
        display: { xs: 'none', md: 'grid' },
        py: 1,
        bgcolor: 'action.hover',
        typography: 'caption',
        fontWeight: 600,
        color: 'text.secondary',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
      }}
    >
      <Box sx={{ gridArea: 'name' }}>Subscription</Box>
      <Box sx={{ gridArea: 'due' }}>{dueLabel}</Box>
      <Box sx={{ gridArea: 'amount', textAlign: 'right' }}>Amount</Box>
      <Box sx={{ gridArea: 'actions' }} />
    </Box>
  );

  const row = (s: Subscription) => {
    const isActive = s.status === 'active';
    const due = dueInfo(s.nextDueDate, today);
    const urgent = isActive && due.tone !== 'later';
    return (
      <Box key={s.id} sx={{ ...ROW_GRID, py: 1.5 }}>
        <Stack
          direction="row"
          spacing={1.5}
          sx={{ gridArea: 'name', alignItems: 'center', minWidth: 0, opacity: isActive ? 1 : 0.6 }}
        >
          <CategoryAvatar category={s.category} size={40} />
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontWeight: 600 }} noWrap>
              {s.name}
            </Typography>
            <Typography variant="body2" color="text.secondary" noWrap>
              {intervalLabel(s.intervalMonths)} · {s.category.name}
              {s.paidCount > 0 && ` · ${formatCurrency(s.totalPaid)} paid`}
            </Typography>
          </Box>
        </Stack>

        {/* The date, and under it how far off it is (coloured when overdue or due within a week). On phones
            this sits under the name, next to the actions. */}
        <Typography
          variant="body2"
          component="div"
          noWrap
          sx={{ gridArea: 'due', pl: { xs: 6.5, md: 0 }, minWidth: 0 }}
        >
          {isActive ? (
            <>
              <Box sx={{ fontWeight: 500 }}>{formatDate(s.nextDueDate)}</Box>
              <Box sx={{ typography: 'caption', color: TONE_COLOR[due.tone], fontWeight: urgent ? 600 : 400 }}>
                {relativeDue(s.nextDueDate, today)}
              </Box>
            </>
          ) : (
            <Box component="span" sx={{ color: 'text.secondary' }}>
              {s.status === 'paused' ? 'Paused' : 'Cancelled'}
            </Box>
          )}
        </Typography>

        <Box sx={{ gridArea: 'amount', textAlign: 'right', opacity: isActive ? 1 : 0.6 }}>
          <Typography sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
            {formatCurrency(s.amount)}
            <Typography component="span" variant="body2" color="text.secondary">
              {perInterval(s.intervalMonths)}
            </Typography>
          </Typography>
          <Typography variant="caption" color="text.secondary" component="div" sx={{ whiteSpace: 'nowrap' }}>
            {s.intervalMonths === 1 ? `${formatCurrency(s.amount * 12)}/yr` : `${formatCurrency(s.monthlyCost)}/mo`}
          </Typography>
        </Box>

        <Stack
          direction="row"
          spacing={0.5}
          sx={{ gridArea: 'actions', alignItems: 'center', justifyContent: 'flex-end' }}
        >
          {isActive && (
            <Button
              size="small"
              variant={urgent ? 'contained' : 'outlined'}
              color={due.tone === 'overdue' ? 'error' : 'primary'}
              disableElevation
              onClick={() => actions.pay(s)}
              sx={{ whiteSpace: 'nowrap' }}
            >
              Mark paid
            </Button>
          )}
          {s.status === 'paused' && (
            <Button size="small" onClick={() => actions.setStatus(s, 'active')}>
              Resume
            </Button>
          )}
          <SubscriptionMenu
            subscription={s}
            onEdit={() => setEditing(s)}
            onSkip={() => actions.skip(s)}
            onUndo={() => actions.undo(s)}
            onStatus={(status) => actions.setStatus(s, status)}
            onDelete={() => setToDelete(s)}
          />
        </Stack>
      </Box>
    );
  };

  const section = (title: string, count: number, body: ReactNode, busy = false) => (
    <Card>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', px: 2, pt: 2, pb: 1.5 }}>
        <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 600 }}>
          {title}
        </Typography>
        {count > 0 && <Chip size="small" label={count} />}
      </Stack>
      <LinearProgress sx={{ visibility: busy ? 'visible' : 'hidden', height: 2 }} />
      {body}
    </Card>
  );

  const list = (items: Subscription[], dueLabel = 'Next bill') => (
    <>
      {header(dueLabel)}
      <Stack divider={<Divider />}>{items.map(row)}</Stack>
    </>
  );

  return (
    <>
      <PageHeader title="Subscriptions" subtitle="Recurring bills, from streaming to insurance" actions={addButton} />

      {error && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          action={
            <Button color="inherit" size="small" onClick={refetch}>
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      {data?.length === 0 ? (
        <Card>
          <Stack spacing={2} sx={{ alignItems: 'center', textAlign: 'center', py: 8, px: 2 }}>
            <AutorenewOutlined sx={{ fontSize: 48, color: 'text.disabled' }} />
            <Box>
              <Typography variant="h6">No subscriptions yet</Typography>
              <Typography variant="body2" color="text.secondary">
                Add Netflix, your gym, insurance… and mark each bill paid when it comes. Payments are recorded as
                expenses.
              </Typography>
            </Box>
            {addButton}
          </Stack>
        </Card>
      ) : (
        <Stack spacing={{ xs: 2, sm: 2.5 }}>
          <Grid container spacing={{ xs: 1.5, sm: 2.5 }}>
            <Grid size={{ xs: 6, md: 4 }}>
              <Summary
                label="Per month"
                icon={<CalendarMonthOutlined />}
                value={data ? formatCurrency(perMonth) : <Skeleton width={120} />}
                footer={data && `${active.length} active${paused ? ` · ${paused} paused` : ''}`}
              />
            </Grid>
            <Grid size={{ xs: 6, md: 4 }}>
              <Summary
                label="Per year"
                icon={<EventRepeatOutlined />}
                value={data ? formatCurrency(perMonth * 12) : <Skeleton width={120} />}
                footer="At today’s prices"
              />
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              {overdue.length ? (
                <Summary
                  label="Overdue"
                  tone="error"
                  icon={<ErrorOutline />}
                  value={`${overdue.length} ${overdue.length === 1 ? 'bill' : 'bills'} · ${formatCurrency(overdueTotal)}`}
                  footer={overdue.map((s) => s.name).join(', ')}
                />
              ) : (
                <Summary
                  label="Next bill"
                  icon={<NotificationsNoneOutlined />}
                  value={data ? (next?.name ?? '—') : <Skeleton width={120} />}
                  footer={
                    next &&
                    `${formatCurrency(next.amount)} · ${formatDate(next.nextDueDate)} · ${relativeDue(next.nextDueDate, today).toLowerCase()}`
                  }
                />
              )}
            </Grid>
          </Grid>

          {section(
            'Active',
            active.length,
            data ? (
              active.length ? (
                list(active)
              ) : (
                <Typography color="text.secondary" sx={{ px: 2, pb: 2 }}>
                  Nothing active right now.
                </Typography>
              )
            ) : (
              <Box sx={{ px: 2, pb: 2 }}>
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} height={56} />
                ))}
              </Box>
            ),
            loading && !!data,
          )}

          {inactive.length > 0 && section('Paused & cancelled', inactive.length, list(inactive, 'Status'))}
        </Stack>
      )}

      <SubscriptionFormDialog
        open={editing !== null}
        subscription={editing === 'new' ? null : editing}
        categories={categories}
        onClose={() => setEditing(null)}
        onSaved={(saved) => {
          setNotice(editing === 'new' ? `Added “${saved.name}”` : `Saved “${saved.name}”`);
          setEditing(null);
          refetch();
        }}
      />
      <DeleteSubscriptionDialog
        subscription={toDelete}
        deleting={deleting}
        onCancel={() => setToDelete(null)}
        onConfirm={confirmDelete}
      />
      {actions.elements}
      <Snackbar
        open={!!notice}
        autoHideDuration={3000}
        onClose={() => setNotice(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        message={notice}
      />
    </>
  );
}
