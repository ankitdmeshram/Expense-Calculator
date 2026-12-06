import InputAdornment from '@mui/material/InputAdornment';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import SearchIcon from '@mui/icons-material/Search';
import type { UserRole } from '@/features/auth';

interface UsersToolbarProps {
  search: string;
  onSearchChange: (value: string) => void;
  role: UserRole | '';
  onRoleChange: (value: UserRole | '') => void;
}

export function UsersToolbar({ search, onSearchChange, role, onRoleChange }: UsersToolbarProps) {
  return (
    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ p: 2 }}>
      <TextField
        placeholder="Search by name or email"
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
        slotProps={{
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" />
              </InputAdornment>
            ),
          },
          htmlInput: { 'aria-label': 'Search users' },
        }}
      />
      <TextField
        select
        label="Role"
        value={role}
        onChange={(e) => onRoleChange(e.target.value as UserRole | '')}
        sx={{ minWidth: { sm: 160 } }}
        fullWidth={false}
        slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
      >
        <MenuItem value="">All roles</MenuItem>
        <MenuItem value="user">User</MenuItem>
        <MenuItem value="admin">Admin</MenuItem>
      </TextField>
    </Stack>
  );
}
