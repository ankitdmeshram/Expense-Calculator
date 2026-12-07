import { useState } from 'react';
import Divider from '@mui/material/Divider';
import ListItemIcon from '@mui/material/ListItemIcon';
import MenuItem from '@mui/material/MenuItem';
import TextField, { type TextFieldProps } from '@mui/material/TextField';
import DateRangeOutlined from '@mui/icons-material/DateRangeOutlined';
import type { DateRange } from '@/shared/types/common';
import { formatDate } from '@/shared/utils/formatDate';
import { ALL_PERIOD_ID, CUSTOM_PERIOD_ID, PERIOD_PRESETS } from './periods';
import { CustomRangeDialog } from './CustomRangeDialog';

interface PeriodSelectProps {
  /** A preset id, CUSTOM_PERIOD_ID, or ALL_PERIOD_ID (only with `allLabel`). */
  periodId: string;
  /** The range in use (shown for a custom period, pre-fills the dialog). Omit for "all". */
  range?: DateRange;
  onPresetChange: (presetId: string) => void;
  onCustomChange: (range: DateRange) => void;
  /** Adds a first item meaning "no date limit", e.g. "All dates". Chosen, it calls onPresetChange(ALL_PERIOD_ID). */
  allLabel?: string;
  label?: string;
  size?: TextFieldProps['size'];
  sx?: TextFieldProps['sx'];
}

/** Preset periods plus "Custom range…", which opens a From–To dialog. */
export function PeriodSelect({
  periodId,
  range,
  onPresetChange,
  onCustomChange,
  allLabel,
  label = 'Period',
  size = 'small',
  sx = { minWidth: 220, alignSelf: { xs: 'stretch', sm: 'center' } },
}: PeriodSelectProps) {
  const [customOpen, setCustomOpen] = useState(false);
  const isCustom = periodId === CUSTOM_PERIOD_ID;
  // With no range yet ("all"), the dialog starts from this month.
  const dialogRange = range ?? PERIOD_PRESETS.find((p) => p.id === 'this-month')!.range(new Date());

  return (
    <>
      <TextField
        select
        size={size}
        label={label}
        value={periodId}
        onChange={(e) => {
          if (e.target.value !== CUSTOM_PERIOD_ID) onPresetChange(e.target.value);
        }}
        fullWidth={false}
        sx={sx}
        slotProps={{
          select: {
            // A custom period shows its dates instead of a name.
            renderValue: (value) => {
              if (value === CUSTOM_PERIOD_ID && range) return `${formatDate(range.from)} – ${formatDate(range.to)}`;
              if (value === ALL_PERIOD_ID) return allLabel ?? '';
              return PERIOD_PRESETS.find((p) => p.id === value)?.label ?? '';
            },
          },
        }}
      >
        {allLabel && <MenuItem value={ALL_PERIOD_ID}>{allLabel}</MenuItem>}
        {allLabel && <Divider />}
        {/* A flat list (no Fragments): Select only recognises its direct children as options. */}
        {PERIOD_PRESETS.flatMap((p) => [
          ...(p.startsGroup ? [<Divider key={`${p.id}-divider`} />] : []),
          <MenuItem key={p.id} value={p.id}>
            {p.label}
          </MenuItem>,
        ])}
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
        initialRange={dialogRange}
        onCancel={() => setCustomOpen(false)}
        onApply={(next) => {
          setCustomOpen(false);
          onCustomChange(next);
        }}
      />
    </>
  );
}
