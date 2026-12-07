import { useState } from 'react';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import DeleteOutlined from '@mui/icons-material/DeleteOutlined';
import EditOutlined from '@mui/icons-material/EditOutlined';
import MoreVert from '@mui/icons-material/MoreVert';
import TableRowsOutlined from '@mui/icons-material/TableRowsOutlined';
import UndoOutlined from '@mui/icons-material/UndoOutlined';
import type { Loan } from '../types/loan.types';

interface LoanMenuProps {
  loan: Loan;
  onSchedule: () => void;
  onEdit: () => void;
  onUndo: () => void;
  onDelete: () => void;
}

/** The ⋮ menu on a loan. */
export function LoanMenu({ loan, onSchedule, onEdit, onUndo, onDelete }: LoanMenuProps) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const pick = (action: () => void) => () => {
    setAnchor(null);
    action();
  };
  // Only EMIs paid since tracking started can be undone.
  const canUndo = loan.nextDueDate > loan.startDate;

  const item = (label: string, icon: React.ReactNode, action: () => void, color?: string) => (
    <MenuItem onClick={pick(action)} sx={{ color }}>
      <ListItemIcon sx={{ color }}>{icon}</ListItemIcon>
      <ListItemText>{label}</ListItemText>
    </MenuItem>
  );

  return (
    <>
      <IconButton size="small" aria-label={`More actions for ${loan.name}`} onClick={(e) => setAnchor(e.currentTarget)}>
        <MoreVert fontSize="small" />
      </IconButton>
      <Menu
        anchorEl={anchor}
        open={!!anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        {item('Repayment schedule', <TableRowsOutlined fontSize="small" />, onSchedule)}
        {item('Edit', <EditOutlined fontSize="small" />, onEdit)}
        {canUndo && item('Undo last EMI paid', <UndoOutlined fontSize="small" />, onUndo)}
        <Divider />
        {item('Delete', <DeleteOutlined fontSize="small" />, onDelete, 'error.main')}
      </Menu>
    </>
  );
}
