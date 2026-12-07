import { useState } from 'react';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import BlockOutlined from '@mui/icons-material/BlockOutlined';
import DeleteOutlined from '@mui/icons-material/DeleteOutlined';
import EditOutlined from '@mui/icons-material/EditOutlined';
import MoreVert from '@mui/icons-material/MoreVert';
import PauseCircleOutlined from '@mui/icons-material/PauseCircleOutlined';
import PlayCircleOutlined from '@mui/icons-material/PlayCircleOutlined';
import SkipNextOutlined from '@mui/icons-material/SkipNextOutlined';
import UndoOutlined from '@mui/icons-material/UndoOutlined';
import type { Subscription, SubscriptionStatus } from '../types/subscription.types';

interface SubscriptionMenuProps {
  subscription: Subscription;
  onEdit: () => void;
  onSkip: () => void;
  onUndo: () => void;
  onStatus: (status: SubscriptionStatus) => void;
  onDelete: () => void;
}

/** The ⋮ menu on a subscription: only the actions that make sense for its state. */
export function SubscriptionMenu({
  subscription: s,
  onEdit,
  onSkip,
  onUndo,
  onStatus,
  onDelete,
}: SubscriptionMenuProps) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const pick = (action: () => void) => () => {
    setAnchor(null);
    action();
  };
  // There's something to undo once the schedule has moved past where it started.
  const canUndo = s.nextDueDate > s.startDate;

  const item = (label: string, icon: React.ReactNode, action: () => void, color?: string) => (
    <MenuItem onClick={pick(action)} sx={{ color }}>
      <ListItemIcon sx={{ color }}>{icon}</ListItemIcon>
      <ListItemText>{label}</ListItemText>
    </MenuItem>
  );

  return (
    <>
      <IconButton size="small" aria-label={`More actions for ${s.name}`} onClick={(e) => setAnchor(e.currentTarget)}>
        <MoreVert fontSize="small" />
      </IconButton>
      <Menu
        anchorEl={anchor}
        open={!!anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        {item('Edit', <EditOutlined fontSize="small" />, onEdit)}
        {s.status === 'active' && item('Skip this bill', <SkipNextOutlined fontSize="small" />, onSkip)}
        {canUndo && item('Undo last paid / skipped', <UndoOutlined fontSize="small" />, onUndo)}
        <Divider />
        {s.status === 'active' && item('Pause', <PauseCircleOutlined fontSize="small" />, () => onStatus('paused'))}
        {s.status !== 'active' &&
          item(s.status === 'paused' ? 'Resume' : 'Reactivate', <PlayCircleOutlined fontSize="small" />, () =>
            onStatus('active'),
          )}
        {s.status !== 'cancelled' &&
          item('Cancel subscription', <BlockOutlined fontSize="small" />, () => onStatus('cancelled'))}
        {item('Delete', <DeleteOutlined fontSize="small" />, onDelete, 'error.main')}
      </Menu>
    </>
  );
}
