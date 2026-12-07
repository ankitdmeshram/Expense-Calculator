import { useState } from 'react';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import ArchiveOutlined from '@mui/icons-material/ArchiveOutlined';
import DeleteOutlined from '@mui/icons-material/DeleteOutlined';
import EditOutlined from '@mui/icons-material/EditOutlined';
import HistoryOutlined from '@mui/icons-material/HistoryOutlined';
import MoreVert from '@mui/icons-material/MoreVert';
import PaymentsOutlined from '@mui/icons-material/PaymentsOutlined';
import SwapHorizOutlined from '@mui/icons-material/SwapHorizOutlined';
import UnarchiveOutlined from '@mui/icons-material/UnarchiveOutlined';
import UpdateOutlined from '@mui/icons-material/UpdateOutlined';
import type { Account } from '../types/account.types';
import { payLabel } from '../utils/accounts';

export interface AccountActions {
  onUpdate: (account: Account) => void;
  onHistory: (account: Account) => void;
  onEdit: (account: Account) => void;
  onArchive: (account: Account) => void;
  onRestore: (account: Account) => void;
  onDelete: (account: Account) => void;
  /** Move money from this account (or, for one you owe, pay it). */
  onMove: (account: Account) => void;
  onPay: (account: Account) => void;
}

/** The ⋮ menu on an account. Archived accounts can only be looked at, restored or deleted. */
export function AccountMenu({ account, ...actions }: AccountActions & { account: Account }) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const pick = (action: (a: Account) => void) => () => {
    setAnchor(null);
    action(account);
  };
  const item = (label: string, icon: React.ReactNode, action: (a: Account) => void, color?: string) => (
    <MenuItem onClick={pick(action)} sx={{ color }}>
      <ListItemIcon sx={{ color }}>{icon}</ListItemIcon>
      <ListItemText>{label}</ListItemText>
    </MenuItem>
  );
  const archived = !!account.archivedAt;

  return (
    <>
      <IconButton
        size="small"
        aria-label={`More actions for ${account.name}`}
        onClick={(e) => {
          e.stopPropagation();
          setAnchor(e.currentTarget);
        }}
      >
        <MoreVert fontSize="small" />
      </IconButton>
      <Menu
        anchorEl={anchor}
        open={!!anchor}
        onClose={() => setAnchor(null)}
        onClick={(e) => e.stopPropagation()}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        {!archived &&
          account.kind === 'liability' &&
          item(payLabel(account), <PaymentsOutlined fontSize="small" />, actions.onPay)}
        {!archived && item('Move money', <SwapHorizOutlined fontSize="small" />, actions.onMove)}
        {!archived && item('Update balance', <UpdateOutlined fontSize="small" />, actions.onUpdate)}
        {item('Activity & history', <HistoryOutlined fontSize="small" />, actions.onHistory)}
        {!archived && item('Edit', <EditOutlined fontSize="small" />, actions.onEdit)}
        {archived
          ? item('Restore', <UnarchiveOutlined fontSize="small" />, actions.onRestore)
          : item('Archive (closed)', <ArchiveOutlined fontSize="small" />, actions.onArchive)}
        <Divider />
        {item('Delete', <DeleteOutlined fontSize="small" />, actions.onDelete, 'error.main')}
      </Menu>
    </>
  );
}
