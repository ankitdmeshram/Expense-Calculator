import { useState } from 'react';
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
import type { AdminUser } from '../types/admin.types';
import { DeleteUserDialog } from './DeleteUserDialog';
import { UsersTable } from './UsersTable';
import { UsersToolbar } from './UsersToolbar';

type Notice = { severity: 'success' | 'error'; message: string } | null;

/** Admin user management: search, filter, paginate, change roles, delete. */
export function UsersManager() {
  const { user: currentUser } = useAuth();
  const [searchInput, setSearchInput] = useState('');
  const [role, setRole] = useState<UserRole | ''>('');
  const [page, setPage] = useState(0); // MUI pagination is 0-based, the API is 1-based
  const [pageSize, setPageSize] = useState(20);
  const search = useDebouncedValue(searchInput.trim());

  const { data, error, loading, refetch } = useAdminUsers(page + 1, pageSize, search, role);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<AdminUser | null>(null);
  const [notice, setNotice] = useState<Notice>(null);

  const changeRole = async (user: AdminUser, nextRole: UserRole) => {
    setBusyUserId(user.id);
    try {
      await adminService.updateRole(user.id, nextRole);
      setNotice({ severity: 'success', message: `${user.name} is now ${nextRole === 'admin' ? 'an admin' : 'a user'}` });
      refetch();
    } catch (err) {
      setNotice({ severity: 'error', message: getErrorMessage(err) });
    } finally {
      setBusyUserId(null);
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    setBusyUserId(toDelete.id);
    try {
      await adminService.deleteUser(toDelete.id);
      setNotice({ severity: 'success', message: `${toDelete.name} was deleted` });
      // If that was the last row on this page, step back a page.
      if (data && data.items.length === 1 && page > 0) setPage(page - 1);
      else refetch();
      setToDelete(null);
    } catch (err) {
      setNotice({ severity: 'error', message: getErrorMessage(err) });
    } finally {
      setBusyUserId(null);
    }
  };

  return (
    <Card>
      <UsersToolbar
        search={searchInput}
        onSearchChange={(value) => {
          setSearchInput(value);
          setPage(0);
        }}
        role={role}
        onRoleChange={(value) => {
          setRole(value);
          setPage(0);
        }}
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
        onRoleChange={changeRole}
        onDelete={setToDelete}
      />
      <TablePagination
        component="div"
        count={data?.total ?? 0}
        page={page}
        rowsPerPage={pageSize}
        rowsPerPageOptions={[10, 20, 50]}
        onPageChange={(_e, next) => setPage(next)}
        onRowsPerPageChange={(e) => {
          setPageSize(Number(e.target.value));
          setPage(0);
        }}
      />

      <DeleteUserDialog
        user={toDelete}
        deleting={!!toDelete && busyUserId === toDelete.id}
        onCancel={() => setToDelete(null)}
        onConfirm={confirmDelete}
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
