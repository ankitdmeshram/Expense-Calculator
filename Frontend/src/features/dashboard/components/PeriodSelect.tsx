import { useState } from 'react';
import Divider from '@mui/material/Divider';
import ListItemIcon from '@mui/material/ListItemIcon';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import DateRangeOutlined from '@mui/icons-material/DateRangeOutlined';
import { formatDate } from '@/shared/utils/formatDate';
import { CUSTOM_PERIOD_ID, PERIOD_PRESETS } from '../constants/periods';
import type { DateRange } from '../types/summary.types';
import { CustomRangeDialog } from './CustomRangeDialog';

interface PeriodSelectProps {
  /** A preset id or CUSTOM_PERIOD_ID. */
  periodId: string;
  /** The range on screen (pre-fills the custom dialog). */
  range: DateRange;
  onPresetChange: (presetId: string) => void;
  onCustomChange: (range: DateRange) => void;
}

/** Preset periods plus "Custom range…", which opens a From–To dialog. */
export function PeriodSelect({ periodId, range, onPresetChange, onCustomChange }: PeriodSelectProps) {
  const [customOpen, setCustomOpen] = useState(false);
  const isCustom = periodId === CUSTOM_PERIOD_ID;

  return (
    <>
      <TextField
        select
        size="small"
        label="Period"
        value={periodId}
        onChange={(e) => {
          if (e.target.value !== CUSTOM_PERIOD_ID) onPresetChange(e.target.value);
        }}
        fullWidth={false}
        sx={{ minWidth: 220, alignSelf: { xs: 'stretch', sm: 'center' } }}
        slotProps={{
          select: {
            // A custom period shows its dates instead of a name.
            renderValue: (value) =>
              value === CUSTOM_PERIOD_ID
                ? `${formatDate(range.from)} – ${formatDate(range.to)}`
                : (PERIOD_PRESETS.find((p) => p.id === value)?.label ?? ''),
          },
        }}
      >
        {PERIOD_PRESETS.map((p) => (
          <MenuItem key={p.id} value={p.id}>
            {p.label}
          </MenuItem>
        ))}
        <Divider />
        {/* onClick (not onChange): choosing it again while it's selected must still reopen the dialog. */}
        <MenuItem value={CUSTOM_PERIOD_ID} onClick={() => setCustomOpen(true)}>
          <ListItemIcon>
            <DateRangeOutlined fontSize="small" />
          </ListItemIcon>
          {isCustom ? 'Change dates…' : 'Custom range…'}
        </MenuItem>
      </TextField>

      <CustomRangeDialog
        open={customOpen}
        initialRange={range}
        onCancel={() => setCustomOpen(false)}
        onApply={(next) => {
          setCustomOpen(false);
          onCustomChange(next);
        }}
      />
    </>
  );
}
