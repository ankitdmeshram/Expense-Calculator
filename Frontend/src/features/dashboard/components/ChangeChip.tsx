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
}

/** "▲ 12% vs previous period", coloured by whether the change is good or bad. */
export function ChangeChip({ current, previous, upIsBad = true }: ChangeChipProps) {
  const change = percentChange(current, previous);
  if (change === null) return <span>Nothing to compare with</span>;

  const up = change > 0;
  const color = Math.round(change) === 0 ? 'default' : up === upIsBad ? 'error' : 'success';
  return (
    <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
      <Chip
        size="small"
        color={color}
        variant="outlined"
        icon={up ? <ArrowUpwardIcon /> : <ArrowDownwardIcon />}
        label={formatPercent(Math.abs(change))}
        sx={{ height: 22, '& .MuiChip-label': { px: 0.75 } }}
      />
      <Typography variant="caption" color="text.secondary">
        vs previous period
      </Typography>
    </Stack>
  );
}
