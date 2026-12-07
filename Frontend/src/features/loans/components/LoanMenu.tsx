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
import CallMadeOutlined from '@mui/icons-material/CallMadeOutlined';
import CallReceivedOutlined from '@mui/icons-material/CallReceivedOutlined';
import ReceiptLongOutlined from '@mui/icons-material/ReceiptLongOutlined';
import UndoOutlined from '@mui/icons-material/UndoOutlined';
import type { Loan } from '../types/loan.types';

interface LoanMenuProps {
  loan: Loan;
  onSchedule: () => void;
  onEdit: () => void;
  onUndo: () => void;
  onDelete: () => void;
  /** Flexi loans. */
  onWithdraw?: () => void;
  onRepay?: () => void;
  /** Flexi loans: the repayment schedule (onSchedule opens the statement). */
  onPlan?: () => void;
}

/** The ⋮ menu on a loan. */
export function LoanMenu({ loan, onSchedule, onEdit, onUndo, onDelete, onWithdraw, onRepay, onPlan }: LoanMenuProps) {
  const flexi = loan.flexi;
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
        {flexi &&
          !loan.completed &&
          onWithdraw &&
          flexi.available > 0 &&
          item('Withdraw', <CallMadeOutlined fontSize="small" />, onWithdraw)}
        {flexi &&
          !loan.completed &&
          onRepay &&
          flexi.used > 0 &&
          item('Repay', <CallReceivedOutlined fontSize="small" />, onRepay)}
        {flexi
          ? item('Statement', <ReceiptLongOutlined fontSize="small" />, onSchedule)
          : item('Repayment schedule', <TableRowsOutlined fontSize="small" />, onSchedule)}
        {flexi && onPlan && item('Repayment schedule', <TableRowsOutlined fontSize="small" />, onPlan)}
        {item('Edit', <EditOutlined fontSize="small" />, onEdit)}
        {canUndo &&
          item(flexi ? 'Undo last due paid' : 'Undo last EMI paid', <UndoOutlined fontSize="small" />, onUndo)}
        <Divider />
        {item('Delete', <DeleteOutlined fontSize="small" />, onDelete, 'error.main')}
      </Menu>
    </>
  );
}
