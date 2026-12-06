import { useState, type FormEvent } from 'react';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { rangeError } from '../constants/periods';
import type { DateRange } from '../types/summary.types';
import { daysInclusive } from '../utils/dateRange';

interface CustomRangeDialogProps {
  open: boolean;
  /** Pre-filled when the dialog opens (usually the range on screen). */
  initialRange: DateRange;
  onCancel: () => void;
  onApply: (range: DateRange) => void;
}

/** Pick any From–To dates (both included). */
export function CustomRangeDialog({ open, initialRange, onCancel, onApply }: CustomRangeDialogProps) {
  const [range, setRange] = useState(initialRange);
  const [submitted, setSubmitted] = useState(false);

  // Start from the range on screen each time the dialog opens.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setRange(initialRange);
      setSubmitted(false);
    }
  }

  const error = rangeError(range);
  const showError = submitted && error;

  const apply = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (!error) onApply(range);
  };

  return (
    <Dialog open={open} onClose={onCancel} maxWidth="xs" fullWidth>
      <form onSubmit={apply} noValidate>
        <DialogTitle>Custom range</DialogTitle>
        <DialogContent>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ pt: 1 }}>
            <TextField
              label="From"
              type="date"
              value={range.from}
              // Moving From past To drags To along, so the range stays valid.
              onChange={(e) => {
                const from = e.target.value;
                setRange((r) => ({ from, to: from && r.to && from > r.to ? from : r.to }));
              }}
              error={!!showError && !range.from}
              slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: range.to || undefined } }}
              autoFocus
            />
            <TextField
              label="To"
              type="date"
              value={range.to}
              onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))}
              error={!!showError && (!range.to || range.from > range.to)}
              slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: range.from || undefined } }}
            />
          </Stack>
          <Typography variant="body2" color={showError ? 'error' : 'text.secondary'} sx={{ mt: 1.5 }} role="status">
            {showError || (error ? 'Both dates are included.' : `${daysInclusive(range.from, range.to)} days, both dates included.`)}
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onCancel}>Cancel</Button>
          <Button type="submit" variant="contained">
            Apply
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
