import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Card from '@mui/material/Card';
import LinearProgress from '@mui/material/LinearProgress';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import { INCOME_SOURCES } from '../constants/sources';
import type { IncomeSource, IncomeSummary } from '../types/income.types';

interface IncomeBySourceProps {
  summary?: IncomeSummary;
  /** The source the list is narrowed to, if any. */
  selected?: IncomeSource;
  /** Tap a source to list only its income; tap it again to list everything. */
  onSelect: (source: IncomeSource | undefined) => void;
}

/** Where the period's income came from, biggest first, each with its share. */
export function IncomeBySource({ summary, selected, onSelect }: IncomeBySourceProps) {
  return (
    <Card sx={{ p: { xs: 2, sm: 2.5 }, height: '100%' }}>
      <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 600 }}>
        By source
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
        {summary?.bySource.length ? 'Tap one to list only its income' : 'Where your money comes from'}
      </Typography>
      {!summary ? (
        <Stack spacing={1.5}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} variant="rounded" height={44} />
          ))}
        </Stack>
      ) : summary.bySource.length === 0 ? (
        <Typography variant="body2" color="text.secondary" sx={{ py: 2 }}>
          No income in this period.
        </Typography>
      ) : (
        <Stack spacing={0.5} sx={{ mx: -1 }}>
          {summary.bySource.map((s) => {
            const { label, icon: Icon, color } = INCOME_SOURCES[s.source];
            const active = selected === s.source;
            return (
              <ButtonBase
                key={s.source}
                onClick={() => onSelect(active ? undefined : s.source)}
                aria-pressed={active}
                sx={{
                  display: 'block',
                  textAlign: 'left',
                  borderRadius: 1,
                  px: 1,
                  py: 0.75,
                  bgcolor: active ? alpha(color, 0.12) : undefined,
                  opacity: selected && !active ? 0.55 : 1,
                  '&:hover': { bgcolor: active ? alpha(color, 0.18) : 'action.hover' },
                }}
              >
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <Icon sx={{ fontSize: 18, color }} />
                  <Typography variant="body2" sx={{ fontWeight: 500, flex: 1, minWidth: 0 }} noWrap>
                    {label}
                    <Typography component="span" variant="caption" color="text.secondary">
                      {' '}
                      · {s.count}
                    </Typography>
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
                    {formatCurrency(s.amount)}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ width: 36, textAlign: 'right' }}>
                    {s.share > 0 && s.share < 0.01 ? '<1%' : `${Math.round(s.share * 100)}%`}
                  </Typography>
                </Stack>
                <Box sx={{ pl: 3.25, pr: 5.5, mt: 0.5 }}>
                  <LinearProgress
                    variant="determinate"
                    value={s.share * 100}
                    sx={{
                      height: 4,
                      borderRadius: 2,
                      bgcolor: alpha(color, 0.12),
                      '& .MuiLinearProgress-bar': { bgcolor: color },
                    }}
                  />
                </Box>
              </ButtonBase>
            );
          })}
        </Stack>
      )}
    </Card>
  );
}
