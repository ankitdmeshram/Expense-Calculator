import { useState, type ReactNode } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import Grid from "@mui/material/Grid";
import LinearProgress from "@mui/material/LinearProgress";
import Skeleton from "@mui/material/Skeleton";
import Snackbar from "@mui/material/Snackbar";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import AddIcon from "@mui/icons-material/Add";
import CalendarMonthOutlined from "@mui/icons-material/CalendarMonthOutlined";
import ErrorOutline from "@mui/icons-material/ErrorOutlineOutlined";
import NotificationsNoneOutlined from "@mui/icons-material/NotificationsNoneOutlined";
import RequestQuoteOutlined from "@mui/icons-material/RequestQuoteOutlined";
import { CategoryAvatar, useCategories } from "@/features/categories";
import type { AccountOption } from "@/shared/components/AccountSelect";
import { PageHeader } from "@/shared/components/PageHeader";
import { SummaryCard } from "@/shared/components/SummaryCard";
import { todayISO } from "@/shared/utils/dates";
import { dueInfo, isUpcoming, relativeDue } from "@/shared/utils/dueDates";
import { formatCurrency } from "@/shared/utils/formatCurrency";
import { formatDate } from "@/shared/utils/formatDate";
import { getErrorMessage } from "@/shared/utils/getErrorMessage";
import { intervalLabel } from "@/shared/utils/intervals";
import { useBillPayments } from "../hooks/useBillPayments";
import { useBills } from "../hooks/useBills";
import { billService } from "../services/billService";
import type { Bill } from "../types/bill.types";
import { BillFormDialog } from "./BillFormDialog";
import { BillMenu } from "./BillMenu";
import { DeleteBillDialog } from "./DeleteBillDialog";

const TONE_COLOR = {
  overdue: "error.main",
  soon: "warning.main",
  later: "text.secondary",
} as const;
const UPCOMING_DAYS = 30;

/**
 * One grid for the header and every row, so the columns line up. From "md" up: Bill · Next due · Amount ·
 * actions. Phones fold each row into two lines: name and amount, then the due date and the actions.
 */
const ROW_GRID = {
  display: "grid",
  alignItems: "center",
  columnGap: 2,
  rowGap: 1,
  px: 2,
  gridTemplateColumns: {
    xs: "minmax(0, 1fr) auto",
    md: "minmax(0, 2fr) minmax(0, 1.2fr) 160px 136px",
  },
  gridTemplateAreas: {
    xs: '"name amount" "due actions"',
    md: '"name due amount actions"',
  },
} as const;

/** "~₹1,800" for an estimate, "Varies" when there is none yet. */
const estimate = (b: Bill) =>
  b.estimatedAmount === null
    ? "Varies"
    : `~${formatCurrency(b.estimatedAmount)}`;

interface BillsViewProps {
  /** Accounts bills can be paid from (given by the page: accounts are another feature). */
  accountOptions?: AccountOption[];
}

/** The Bills screen: what's due soon, active bills with their next due date, then paused and stopped ones. */
export function BillsView({ accountOptions }: BillsViewProps) {
  const { data, error, loading, refetch } = useBills();
  const { data: categories = [] } = useCategories();
  const [today] = useState(todayISO);
  const [editing, setEditing] = useState<Bill | "new" | null>(null);
  const [toDelete, setToDelete] = useState<Bill | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const actions = useBillPayments(refetch, accountOptions);

  const active = data?.filter((b) => b.status === "active") ?? [];
  const inactive = data?.filter((b) => b.status !== "active") ?? [];
  const perMonth = active.reduce((sum, b) => sum + (b.monthlyEstimate ?? 0), 0);
  const unestimated = active.filter((b) => b.estimatedAmount === null).length;
  const upcoming = active.filter((b) =>
    isUpcoming(b.nextDueDate, today, UPCOMING_DAYS),
  );
  const upcomingTotal = upcoming.reduce(
    (sum, b) => sum + (b.estimatedAmount ?? 0),
    0,
  );
  const next = active[0]; // the list comes soonest first
  const overdue = active.filter((b) => b.nextDueDate < today);
  const paused = inactive.filter((b) => b.status === "paused").length;

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await billService.remove(toDelete.id);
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
    <Button
      variant="contained"
      startIcon={<AddIcon />}
      onClick={() => setEditing("new")}
    >
      Add bill
    </Button>
  );

  const header = (dueLabel: string) => (
    <Box
      sx={{
        ...ROW_GRID,
        display: { xs: "none", md: "grid" },
        py: 1,
        bgcolor: "action.hover",
        typography: "caption",
        fontWeight: 600,
        color: "text.secondary",
        textTransform: "uppercase",
        letterSpacing: 0.5,
      }}
    >
      <Box sx={{ gridArea: "name" }}>Bill</Box>
      <Box sx={{ gridArea: "due" }}>{dueLabel}</Box>
      <Box sx={{ gridArea: "amount", textAlign: "right" }}>Amount</Box>
      <Box sx={{ gridArea: "actions" }} />
    </Box>
  );

  const row = (b: Bill) => {
    const isActive = b.status === "active";
    const due = dueInfo(b.nextDueDate, today);
    const urgent = isActive && due.tone !== "later";
    return (
      <Box key={b.id} sx={{ ...ROW_GRID, py: 1.5 }}>
        <Stack
          direction="row"
          spacing={1.5}
          sx={{
            gridArea: "name",
            alignItems: "center",
            minWidth: 0,
            opacity: isActive ? 1 : 0.6,
          }}
        >
          <CategoryAvatar category={b.category} size={40} />
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontWeight: 600 }} noWrap>
              {b.name}
            </Typography>
            <Typography variant="body2" color="text.secondary" noWrap>
              {intervalLabel(b.intervalMonths)} · {b.category.name}
              {b.account && ` · from ${b.account.name}`}
              {b.paidCount > 0 && ` · ${formatCurrency(b.totalPaid)} paid`}
            </Typography>
          </Box>
        </Stack>

        {/* The date, and under it how far off it is (coloured when overdue or due within a week). On phones
            this sits under the name, next to the actions. */}
        <Typography
          variant="body2"
          component="div"
          noWrap
          sx={{ gridArea: "due", pl: { xs: 6.5, md: 0 }, minWidth: 0 }}
        >
          {isActive ? (
            <>
              <Box sx={{ fontWeight: 500 }}>{formatDate(b.nextDueDate)}</Box>
              <Box
                sx={{
                  typography: "caption",
                  color: TONE_COLOR[due.tone],
                  fontWeight: urgent ? 600 : 400,
                }}
              >
                {relativeDue(b.nextDueDate, today)}
              </Box>
            </>
          ) : (
            <Box component="span" sx={{ color: "text.secondary" }}>
              {b.status === "paused" ? "Paused" : "Stopped"}
            </Box>
          )}
        </Typography>

        {/* The estimate, and under it the last bill actually paid (bills change every time). */}
        <Box
          sx={{
            gridArea: "amount",
            textAlign: "right",
            opacity: isActive ? 1 : 0.6,
          }}
        >
          <Typography
            sx={{
              fontWeight: 600,
              whiteSpace: "nowrap",
              color: b.estimatedAmount === null ? "text.secondary" : undefined,
            }}
          >
            {estimate(b)}
          </Typography>
          <Typography
            variant="caption"
            color="text.secondary"
            component="div"
            sx={{ whiteSpace: "nowrap" }}
          >
            {b.lastPaidAmount !== null
              ? `Last ${formatCurrency(b.lastPaidAmount)}`
              : "Not paid yet"}
          </Typography>
        </Box>

        <Stack
          direction="row"
          spacing={0.5}
          sx={{
            gridArea: "actions",
            alignItems: "center",
            justifyContent: "flex-end",
          }}
        >
          {isActive && (
            <Button
              size="small"
              variant={urgent ? "contained" : "outlined"}
              color={due.tone === "overdue" ? "error" : "primary"}
              disableElevation
              onClick={() => actions.pay(b)}
              sx={{ whiteSpace: "nowrap" }}
            >
              Mark paid
            </Button>
          )}
          {b.status === "paused" && (
            <Button size="small" onClick={() => actions.setStatus(b, "active")}>
              Resume
            </Button>
          )}
          <BillMenu
            bill={b}
            onEdit={() => setEditing(b)}
            onSkip={() => actions.skip(b)}
            onUndo={() => actions.undo(b)}
            onStatus={(status) => actions.setStatus(b, status)}
            onDelete={() => setToDelete(b)}
          />
        </Stack>
      </Box>
    );
  };

  const section = (
    title: string,
    count: number,
    body: ReactNode,
    busy = false,
  ) => (
    <Card>
      <Stack
        direction="row"
        spacing={1}
        sx={{ alignItems: "center", px: 2, pt: 2, pb: 1.5 }}
      >
        <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 600 }}>
          {title}
        </Typography>
        {count > 0 && <Chip size="small" label={count} />}
      </Stack>
      <LinearProgress
        sx={{ visibility: busy ? "visible" : "hidden", height: 2 }}
      />
      {body}
    </Card>
  );

  const list = (items: Bill[], dueLabel = "Next due") => (
    <>
      {header(dueLabel)}
      <Stack divider={<Divider />}>{items.map(row)}</Stack>
    </>
  );

  return (
    <>
      <PageHeader
        title="Bills"
        subtitle="Electricity, water, phone… bills that change every time"
        actions={addButton}
      />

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
          <Stack
            spacing={2}
            sx={{ alignItems: "center", textAlign: "center", py: 8, px: 2 }}
          >
            <RequestQuoteOutlined
              sx={{ fontSize: 48, color: "text.disabled" }}
            />
            <Box>
              <Typography variant="h6">No bills yet</Typography>
              <Typography variant="body2" color="text.secondary">
                Add electricity, water, gas, your phone or card statement… then
                enter the amount and mark it paid when each bill comes. Payments
                are recorded as expenses.
              </Typography>
            </Box>
            {addButton}
          </Stack>
        </Card>
      ) : (
        <Stack spacing={{ xs: 2, sm: 2.5 }}>
          <Grid container spacing={{ xs: 1.5, sm: 2.5 }}>
            <Grid size={{ xs: 6, md: 4 }}>
              <SummaryCard
                label={`Due in ${UPCOMING_DAYS} days`}
                icon={<RequestQuoteOutlined />}
                value={
                  data ? (
                    `~${formatCurrency(upcomingTotal)}`
                  ) : (
                    <Skeleton width={120} />
                  )
                }
                footer={
                  data &&
                  `${upcoming.length} ${upcoming.length === 1 ? "bill" : "bills"}, estimated`
                }
              />
            </Grid>
            <Grid size={{ xs: 6, md: 4 }}>
              <SummaryCard
                label="Per month"
                icon={<CalendarMonthOutlined />}
                value={
                  data ? (
                    `~${formatCurrency(perMonth)}`
                  ) : (
                    <Skeleton width={120} />
                  )
                }
                footer={
                  data &&
                  [
                    `${active.length} active`,
                    paused > 0 && `${paused} paused`,
                    unestimated > 0 && `${unestimated} without an estimate`,
                  ]
                    .filter(Boolean)
                    .join(" · ")
                }
              />
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              {overdue.length ? (
                <SummaryCard
                  label="Overdue"
                  tone="error"
                  icon={<ErrorOutline />}
                  value={`${overdue.length} ${overdue.length === 1 ? "bill" : "bills"}`}
                  footer={overdue.map((b) => b.name).join(", ")}
                />
              ) : (
                <SummaryCard
                  label="Next bill"
                  icon={<NotificationsNoneOutlined />}
                  value={data ? (next?.name ?? "—") : <Skeleton width={120} />}
                  footer={
                    next &&
                    `${estimate(next)} · ${formatDate(next.nextDueDate)} · ${relativeDue(next.nextDueDate, today).toLowerCase()}`
                  }
                />
              )}
            </Grid>
          </Grid>

          {section(
            "Active",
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

          {inactive.length > 0 &&
            section(
              "Paused & stopped",
              inactive.length,
              list(inactive, "Status"),
            )}
        </Stack>
      )}

      <BillFormDialog
        open={editing !== null}
        bill={editing === "new" ? null : editing}
        categories={categories}
        accounts={accountOptions}
        onClose={() => setEditing(null)}
        onSaved={(saved) => {
          setNotice(
            editing === "new"
              ? `Added “${saved.name}”`
              : `Saved “${saved.name}”`,
          );
          setEditing(null);
          refetch();
        }}
      />
      <DeleteBillDialog
        bill={toDelete}
        deleting={deleting}
        onCancel={() => setToDelete(null)}
        onConfirm={confirmDelete}
      />
      {actions.elements}
      <Snackbar
        open={!!notice}
        autoHideDuration={3000}
        onClose={() => setNotice(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
        message={notice}
      />
    </>
  );
}
