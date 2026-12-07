import Avatar from '@mui/material/Avatar';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import BlockOutlined from '@mui/icons-material/BlockOutlined';
import DeleteOutlined from '@mui/icons-material/DeleteOutlined';
import LockOpenOutlined from '@mui/icons-material/LockOpenOutlined';
import type { UserRole } from '@/features/auth';
import { formatDate } from '@/shared/utils/formatDate';
import type { AdminUser } from '../types/admin.types';

interface UsersTableProps {
  users: AdminUser[];
  currentUserId: string;
  busyUserId: string | null;
  loading: boolean;
  onRoleChange: (user: AdminUser, role: UserRole) => void;
  onToggleDisabled: (user: AdminUser) => void;
  onDelete: (user: AdminUser) => void;
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('');

export function UsersTable({ users, currentUserId, busyUserId, loading, onRoleChange, onToggleDisabled, onDelete }: UsersTableProps) {
  return (
    <TableContainer>
      <Table size="small" sx={{ minWidth: 760 }}>
        <TableHead>
          <TableRow>
            <TableCell>Name</TableCell>
            <TableCell>Email</TableCell>
            <TableCell>Role</TableCell>
            <TableCell>Status</TableCell>
            <TableCell>Joined</TableCell>
            <TableCell align="right">Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {users.length === 0 && !loading && (
            <TableRow>
              <TableCell colSpan={6} sx={{ py: 6, textAlign: 'center', color: 'text.secondary' }}>
                No users match these filters.
              </TableCell>
            </TableRow>
          )}
          {users.map((user) => {
            const isSelf = user.id === currentUserId;
            const busy = busyUserId === user.id;
            const disabled = !!user.disabledAt;
            const toggleHint = isSelf
              ? 'You can’t disable yourself'
              : disabled
                ? 'Enable account'
                : user.role === 'admin'
                  ? 'Remove the admin role before disabling'
                  : 'Disable account (keeps their data)';
            return (
              <TableRow key={user.id} hover>
                <TableCell>
                  <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                    <Avatar sx={{ width: 32, height: 32, fontSize: 13, bgcolor: 'primary.main' }}>
                      {initials(user.name)}
                    </Avatar>
                    <Typography variant="body2" sx={{ fontWeight: 500 }}>
                      {user.name}
                    </Typography>
                    {isSelf && <Chip label="You" size="small" variant="outlined" />}
                  </Stack>
                </TableCell>
                <TableCell>{user.email}</TableCell>
                <TableCell>
                  {isSelf ? (
                    <Tooltip title="You can’t change your own role">
                      <Chip label="Admin" color="primary" size="small" />
                    </Tooltip>
                  ) : (
                    <Select
                      size="small"
                      value={user.role}
                      disabled={busy || (disabled && user.role !== 'admin')}
                      onChange={(e) => onRoleChange(user, e.target.value as UserRole)}
                      inputProps={{ 'aria-label': `Role for ${user.name}` }}
                      sx={{ minWidth: 110 }}
                    >
                      <MenuItem value="user">User</MenuItem>
                      <MenuItem value="admin">Admin</MenuItem>
                    </Select>
                  )}
                </TableCell>
                <TableCell>
                  {user.disabledAt ? (
                    <Tooltip title={`Disabled on ${formatDate(user.disabledAt)}`}>
                      <Chip label="Disabled" color="warning" size="small" />
                    </Tooltip>
                  ) : (
                    <Chip label="Active" color="success" size="small" variant="outlined" />
                  )}
                </TableCell>
                <TableCell>{formatDate(user.createdAt)}</TableCell>
                <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                  <Tooltip title={toggleHint}>
                    <span>
                      <IconButton
                        disabled={isSelf || busy || (!disabled && user.role === 'admin')}
                        onClick={() => onToggleDisabled(user)}
                        aria-label={`${disabled ? 'Enable' : 'Disable'} ${user.name}`}
                      >
                        {disabled ? <LockOpenOutlined /> : <BlockOutlined />}
                      </IconButton>
                    </span>
                  </Tooltip>
                  <Tooltip title={isSelf ? 'You can’t delete yourself' : 'Delete user'}>
                    {/* span keeps the tooltip working on a disabled button */}
                    <span>
                      <IconButton
                        color="error"
                        disabled={isSelf || busy}
                        onClick={() => onDelete(user)}
                        aria-label={`Delete ${user.name}`}
                      >
                        <DeleteOutlined />
                      </IconButton>
                    </span>
                  </Tooltip>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
