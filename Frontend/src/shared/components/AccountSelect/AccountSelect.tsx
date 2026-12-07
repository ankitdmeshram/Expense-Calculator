import type { Ref } from 'react';
import Box from '@mui/material/Box';
import ListItemText from '@mui/material/ListItemText';
import MenuItem from '@mui/material/MenuItem';
import TextField, { type TextFieldProps } from '@mui/material/TextField';
import type { AccountOption } from './accountOptions';

interface AccountSelectProps {
  label: string;
  /** The account's id; '' for none. */
  value: string;
  onChange: (accountId: string) => void;
  options: AccountOption[];
  helperText?: string;
  /** The first item, meaning no account. */
  emptyLabel?: string;
  /** Shown greyed out while no account is picked (instead of `emptyLabel`). */
  placeholder?: string;
  error?: boolean;
  name?: string;
  onBlur?: () => void;
  inputRef?: Ref<HTMLInputElement>;
  size?: TextFieldProps['size'];
  sx?: TextFieldProps['sx'];
}

/** Pick one of the user's accounts (icon, name, type and balance), or none. */
export function AccountSelect({
  label,
  value,
  onChange,
  options,
  helperText,
  emptyLabel = 'Not tracked',
  placeholder,
  error,
  name,
  onBlur,
  inputRef,
  size,
  sx,
}: AccountSelectProps) {
  return (
    <TextField
      select
      label={label}
      name={name}
      value={options.some((a) => a.id === value) ? value : ''}
      onChange={(e) => onChange(e.target.value)}
      onBlur={onBlur}
      inputRef={inputRef}
      error={error}
      helperText={helperText}
      size={size}
      sx={sx}
      slotProps={{
        select: {
          displayEmpty: true,
          renderValue: (id) =>
            options.find((a) => a.id === id)?.name ??
            (placeholder ? <Box sx={{ color: 'text.disabled' }}>{placeholder}</Box> : emptyLabel),
          MenuProps: { slotProps: { paper: { sx: { maxHeight: 360 } } } },
        },
        inputLabel: { shrink: true },
      }}
    >
      <MenuItem value="" sx={{ color: 'text.secondary' }}>
        {emptyLabel}
      </MenuItem>
      {options.map((account) => (
        <MenuItem key={account.id} value={account.id} sx={{ gap: 1.5 }}>
          {account.icon}
          <ListItemText primary={account.name} secondary={account.detail} sx={{ my: 0 }} />
        </MenuItem>
      ))}
    </TextField>
  );
}
