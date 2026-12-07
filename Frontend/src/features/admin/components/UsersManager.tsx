import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Divider from '@mui/material/Divider';
import LinearProgress from '@mui/material/LinearProgress';
import Snackbar from '@mui/material/Snackbar';
import TablePagination from '@mui/material/TablePagination';
import { useAuth, type UserRole } from '@/features/auth';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { getErrorMessage } from '@/shared/utils/getErrorMessage';
import { useAdminUsers } from '../hooks/useAdminUsers';
import { adminService } from '../services/adminService';
import type { AdminUser, UserStatus } from '../types/admin.types';
import { ConfirmUserActionDialog } from './ConfirmUserActionDialog';
import { DeleteUserDialog } from './DeleteUserDialog';
import { UsersTable } from './UsersTable';
import { UsersToolbar } from './UsersToolbar';

type Notice = { severity: 'success' | 'error'; message: string } | null;
type PendingChange = { kind: 'role'; user: AdminUser; role: UserRole } | { kind: 'status'; user: AdminUser; status: UserStatus };

const PAGE_SIZES = [10, 20, 50];
const DEFAULT_PAGE_SIZE = 20;

const pick = <T extends string>(value: string | null, allowed: readonly T[]): T | '' =>
  allowed.includes(value as T) ? (value as T) : '';

/**
 * Admin user management: search, filter, paginate, change roles, disable/enable, delete.
 * Filters and page live in the URL (?q=&role=&status=&page=&size=), so refresh, back and shared links keep them.
 */
export function UsersManager() {
  const { user: currentUser } = useAuth();
  const [params, setParams] = useSearchParams();
  const urlSearch = params.get('q') ?? '';
  const role = pick(params.get('role'), ['user', 'admin'] as const);
  const status = pick(params.get('status'), ['active', 'disabled'] as const);
  const page = Math.max(0, (Number(params.get('page')) || 1) - 1); // MUI is 0-based, the URL and API are 1-based
  const sizeParam = Number(params.get('size'));
  const pageSize = PAGE_SIZES.includes(sizeParam) ? sizeParam : DEFAULT_PAGE_SIZE;

  /** Sets (or clears, for '' / null) URL params. Any change but paging goes back to page 1. */
  const updateParams = (changes: Record<string, string | number | null>) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (!('page' in changes)) next.delete('page');
        for (const [key, value] of Object.entries(changes)) {
          if (value === null || value === '') next.delete(key);
          else next.set(key, String(value));
        }
        if (next.get('page') === '1') next.delete('page');
        if (next.get('size') === String(DEFAULT_PAGE_SIZE)) next.delete('size');
        return next;
      },
      { replace: true },
    );

  // The search box updates the URL once typing pauses. If the URL changes on its own (back button),
  // the box follows it.
  const [searchInput, setSearchInput] = useState(urlSearch);
  const [seenUrlSearch, setSeenUrlSearch] = useState(urlSearch);
  if (urlSearch !== seenUrlSearch) {
    setSeenUrlSearch(urlSearch);
    if (urlSearch !== searchInput.trim()) setSearchInput(urlSearch);
  }
  const debouncedSearch = useDebouncedValue(searchInput.trim());
  const latest = useRef({ urlSearch, updateParams });
  useEffect(() => {
    latest.current = { urlSearch, updateParams };
  });
  useEffect(() => {
    if (debouncedSearch !== latest.current.urlSearch) latest.current.updateParams({ q: debouncedSearch });
  }, [debouncedSearch]);

  const { data, error, loading, refetch } = useAdminUsers(page + 1, pageSize, { search: urlSearch, role, status });
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [pending, setPending] = useState<PendingChange | null>(null);
  const [toDelete, setToDelete] = useState<AdminUser | null>(null);
  const [notice, setNotice] = useState<Notice>(null);

  /** Runs a change for `user`, reports the outcome and reloads. Returns whether it worked. */
  const run = async (user: AdminUser, action: () => Promise<unknown>, success: string) => {
    setBusyUserId(user.id);
    try {
      await action();
      setNotice({ severity: 'success', message: success });
      return true;
    } catch (err) {
      setNotice({ severity: 'error', message: getErrorMessage(err) });
      return false;
    } finally {
      setBusyUserId(null);
    }
  };

  const confirmPending = async () => {
    if (!pending) return;
    const { user } = pending;
    const ok =
      pending.kind === 'role'
        ? await run(
            user,
            () => adminService.updateRole(user.id, pending.role),
            `${user.name} is now ${pending.role === 'admin' ? 'an admin' : 'a user'}`,
          )
        : await run(
            user,
            () => adminService.updateStatus(user.id, pending.status),
            `${user.name} was ${pending.status === 'disabled' ? 'disabled' : 'enabled'}`,
          );
    if (ok) {
      setPending(null);
      refetch();
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    const ok = await run(toDelete, () => adminService.deleteUser(toDelete.id), `${toDelete.name} was deleted`);
    if (!ok) return;
    setToDelete(null);
    // If that was the last row on this page, step back a page.
    if (data && data.items.length === 1 && page > 0) updateParams({ page });
    else refetch();
  };

  return (
    <Card>
      <UsersToolbar
        search={searchInput}
        onSearchChange={setSearchInput}
        role={role}
        onRoleChange={(value) => updateParams({ role: value })}
        status={status}
        onStatusChange={(value) => updateParams({ status: value })}
      />
      <Divider />
      <LinearProgress sx={{ visibility: loading ? 'visible' : 'hidden' }} />

      {error && (
        <Alert
          severity="error"
          sx={{ m: 2 }}
          action={
            <Button color="inherit" size="small" onClick={refetch}>
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      <UsersTable
        users={data?.items ?? []}
        currentUserId={currentUser?.id ?? ''}
        busyUserId={busyUserId}
        loading={loading}
        onRoleChange={(user, next) => setPending({ kind: 'role', user, role: next })}
        onToggleDisabled={(user) =>
          setPending({ kind: 'status', user, status: user.disabledAt ? 'active' : 'disabled' })
        }
        onDelete={setToDelete}
      />
      <TablePagination
        component="div"
        count={data?.total ?? 0}
        page={page}
        rowsPerPage={pageSize}
        rowsPerPageOptions={PAGE_SIZES}
        onPageChange={(_e, next) => updateParams({ page: next + 1 })}
        onRowsPerPageChange={(e) => updateParams({ size: Number(e.target.value) })}
      />

      <ConfirmUserActionDialog
        open={!!pending}
        busy={!!pending && busyUserId === pending.user.id}
        onCancel={() => setPending(null)}
        onConfirm={confirmPending}
        {...describe(pending)}
      />
      <DeleteUserDialog
        user={toDelete}
        deleting={!!toDelete && busyUserId === toDelete.id}
        onCancel={() => setToDelete(null)}
        onConfirm={confirmDelete}
        onDisableInstead={() => {
          if (toDelete) setPending({ kind: 'status', user: toDelete, status: 'disabled' });
          setToDelete(null);
        }}
      />
      <Snackbar
        open={!!notice}
        autoHideDuration={4000}
        onClose={() => setNotice(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        {notice ? (
          <Alert severity={notice.severity} variant="filled" onClose={() => setNotice(null)}>
            {notice.message}
          </Alert>
        ) : undefined}
      </Snackbar>
    </Card>
  );
}

/** Dialog wording for a pending role or status change. */
function describe(pending: PendingChange | null) {
  if (!pending) return { title: '', message: '', confirmLabel: '' };
  const who = (
    <>
      <strong>{pending.user.name}</strong> ({pending.user.email})
    </>
  );
  if (pending.kind === 'role') {
    return pending.role === 'admin'
      ? {
          title: 'Make admin?',
          message: <>{who} will be able to manage every user, including changing roles and deleting accounts.</>,
          confirmLabel: 'Make admin',
          color: 'warning' as const,
        }
      : {
          title: 'Remove admin role?',
          message: <>{who} will lose access to the admin area at once.</>,
          confirmLabel: 'Remove admin',
        };
  }
  return pending.status === 'disabled'
    ? {
        title: 'Disable account?',
        message: <>{who} will be signed out and won’t be able to sign in. Their data is kept, and you can enable the account again later.</>,
        confirmLabel: 'Disable',
        color: 'warning' as const,
      }
    : {
        title: 'Enable account?',
        message: <>{who} will be able to sign in again.</>,
        confirmLabel: 'Enable',
      };
}
