import { useState } from 'react';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Tooltip from '@mui/material/Tooltip';
import DeleteOutlined from '@mui/icons-material/DeleteOutlined';
import EditOutlined from '@mui/icons-material/EditOutlined';
import EventRepeatOutlined from '@mui/icons-material/EventRepeatOutlined';
import MoreVertIcon from '@mui/icons-material/MoreVert';

interface IncomeRowActionsProps {
  title: string;
  onRepeat: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

/** "Add again", edit and delete: three buttons from "sm" up; one menu on phones, so the title keeps its room. */
export function IncomeRowActions({ title, onRepeat, onEdit, onDelete }: IncomeRowActionsProps) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const pick = (action: () => void) => () => {
    setAnchor(null);
    action();
  };
  return (
    <>
      <Box sx={{ display: { xs: 'none', sm: 'inline-flex' } }}>
        <Tooltip title="Add again, a month later">
          <IconButton size="small" aria-label={`Add ${title} again`} onClick={onRepeat}>
            <EventRepeatOutlined fontSize="small" />
          </IconButton>
        </Tooltip>
        <Tooltip title="Edit">
          <IconButton size="small" aria-label={`Edit ${title}`} onClick={onEdit}>
            <EditOutlined fontSize="small" />
          </IconButton>
        </Tooltip>
        <Tooltip title="Delete">
          <IconButton size="small" color="error" aria-label={`Delete ${title}`} onClick={onDelete}>
            <DeleteOutlined fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>
      <IconButton
        size="small"
        aria-label={`Actions for ${title}`}
        onClick={(e) => setAnchor(e.currentTarget)}
        sx={{ display: { sm: 'none' } }}
      >
        <MoreVertIcon fontSize="small" />
      </IconButton>
      <Menu anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(null)}>
        <MenuItem onClick={pick(onRepeat)}>
          <ListItemIcon>
            <EventRepeatOutlined fontSize="small" />
          </ListItemIcon>
          Add again, a month later
        </MenuItem>
        <MenuItem onClick={pick(onEdit)}>
          <ListItemIcon>
            <EditOutlined fontSize="small" />
          </ListItemIcon>
          Edit
        </MenuItem>
        <MenuItem onClick={pick(onDelete)} sx={{ color: 'error.main' }}>
          <ListItemIcon sx={{ color: 'inherit' }}>
            <DeleteOutlined fontSize="small" />
          </ListItemIcon>
          Delete
        </MenuItem>
      </Menu>
    </>
  );
}
