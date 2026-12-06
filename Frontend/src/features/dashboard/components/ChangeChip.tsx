import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import { formatPercent, percentChange } from '../utils/labels';

interface ChangeChipProps {
  current: number;
  previous: number;
  /** true when going up is bad (spending): up shows red, down shows green. */
  upIsBad?: boolean;
  /** Just the chip (for tables): no "vs previous period", and "New" when there was nothing before. */
  compact?: boolean;
}

const chipSx = { height: 22, '& .MuiChip-label': { px: 0.75 } } as const;

/** "▲ 12% vs previous period", coloured by whether the change is good or bad. */
export function ChangeChip({ current, previous, upIsBad = true, compact = false }: ChangeChipProps) {
  const change = percentChange(current, previous);
  if (change === null) {
    if (!compact) return <span>Nothing to compare with</span>;
    return current > 0 ? <Chip size="small" variant="outlined" label="New" sx={chipSx} /> : <span>—</span>;
  }

  const up = change > 0;
  const flat = Math.round(change) === 0; // no arrow on "0%"
  const color = flat ? 'default' : up === upIsBad ? 'error' : 'success';
  const chip = (
    <Chip
      size="small"
      color={color}
      variant="outlined"
      icon={flat ? undefined : up ? <ArrowUpwardIcon /> : <ArrowDownwardIcon />}
      label={formatPercent(Math.abs(change))}
      aria-label={flat ? 'No change vs previous period' : `${up ? 'Up' : 'Down'} ${formatPercent(Math.abs(change))} vs previous period`}
      sx={chipSx}
    />
  );
  if (compact) return chip;
  return (
    <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
      {chip}
      <Typography variant="caption" color="text.secondary">
        vs previous period
      </Typography>
    </Stack>
  );
}
