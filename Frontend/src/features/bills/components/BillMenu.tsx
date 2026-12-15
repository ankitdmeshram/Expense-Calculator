import { useState, type ReactNode } from "react";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import BlockOutlined from "@mui/icons-material/BlockOutlined";
import DeleteOutlined from "@mui/icons-material/DeleteOutlined";
import EditOutlined from "@mui/icons-material/EditOutlined";
import MoreVert from "@mui/icons-material/MoreVert";
import PauseCircleOutlined from "@mui/icons-material/PauseCircleOutlined";
import PlayCircleOutlined from "@mui/icons-material/PlayCircleOutlined";
import SkipNextOutlined from "@mui/icons-material/SkipNextOutlined";
import UndoOutlined from "@mui/icons-material/UndoOutlined";
import type { Bill, BillStatus } from "../types/bill.types";

interface BillMenuProps {
  bill: Bill;
  onEdit: () => void;
  onSkip: () => void;
  onUndo: () => void;
  onStatus: (status: BillStatus) => void;
  onDelete: () => void;
}

/** The ⋮ menu on a bill: only the actions that make sense for its state. */
export function BillMenu({
  bill: b,
  onEdit,
  onSkip,
  onUndo,
  onStatus,
  onDelete,
}: BillMenuProps) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const pick = (action: () => void) => () => {
    setAnchor(null);
    action();
  };
  // There's something to undo once the schedule has moved past where it started.
  const canUndo = b.nextDueDate > b.startDate;

  const item = (
    label: string,
    icon: ReactNode,
    action: () => void,
    color?: string,
  ) => (
    <MenuItem onClick={pick(action)} sx={{ color }}>
      <ListItemIcon sx={{ color }}>{icon}</ListItemIcon>
      <ListItemText>{label}</ListItemText>
    </MenuItem>
  );

  return (
    <>
      <IconButton
        size="small"
        aria-label={`More actions for ${b.name}`}
        onClick={(e) => setAnchor(e.currentTarget)}
      >
        <MoreVert fontSize="small" />
      </IconButton>
      <Menu
        anchorEl={anchor}
        open={!!anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
      >
        {item("Edit", <EditOutlined fontSize="small" />, onEdit)}
        {b.status === "active" &&
          item("Skip this bill", <SkipNextOutlined fontSize="small" />, onSkip)}
        {canUndo &&
          item(
            "Undo last paid / skipped",
            <UndoOutlined fontSize="small" />,
            onUndo,
          )}
        <Divider />
        {b.status === "active" &&
          item("Pause", <PauseCircleOutlined fontSize="small" />, () =>
            onStatus("paused"),
          )}
        {b.status !== "active" &&
          item(
            b.status === "paused" ? "Resume" : "Restart",
            <PlayCircleOutlined fontSize="small" />,
            () => onStatus("active"),
          )}
        {b.status !== "stopped" &&
          item("Stop tracking", <BlockOutlined fontSize="small" />, () =>
            onStatus("stopped"),
          )}
        {item(
          "Delete",
          <DeleteOutlined fontSize="small" />,
          onDelete,
          "error.main",
        )}
      </Menu>
    </>
  );
}
