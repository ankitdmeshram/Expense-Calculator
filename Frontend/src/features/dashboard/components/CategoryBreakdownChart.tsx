import { useMemo } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { CategoryAvatar } from '@/features/categories';
import { EChart, useChartTheme, type EChartsOption } from '@/shared/components/EChart';
import { formatCompactCurrency, formatCurrency } from '@/shared/utils/formatCurrency';
import type { SpendingSummary } from '../types/summary.types';
import { escapeHtml, formatPercent, formatShare } from '../utils/labels';
import { countLabel } from './chartBase';

/** How many categories get a row in the list next to the donut; the rest are summed up. */
const LIST_SIZE = 5;

interface CategoryBreakdownChartProps {
  summary: SpendingSummary;
  height: number;
  /** Where a slice or a list row goes, e.g. that category's expenses in this period. */
  categoryLink?: (categoryId: string) => string;
}

/** Donut of spending per category (in each category's own colour), with a ranked list beside it. */
export function CategoryBreakdownChart({ summary, height, categoryLink }: CategoryBreakdownChartProps) {
  const theme = useChartTheme();
  const navigate = useNavigate();
  const { byCategory, total } = summary;

  const option = useMemo<EChartsOption>(
    () => ({
      title: {
        text: formatCompactCurrency(total.amount),
        subtext: 'Total',
        left: 'center',
        top: 'center',
        itemGap: 2,
        textStyle: { color: theme.text, fontSize: 20, fontWeight: 700 },
        subtextStyle: { color: theme.textSecondary },
      },
      tooltip: {
        trigger: 'item',
        formatter: ({ dataIndex }: { dataIndex: number }) => {
          const c = byCategory[dataIndex];
          if (!c) return '';
          return `${escapeHtml(c.category.name)}<br/><b>${formatCurrency(c.amount)}</b> · ${formatPercent(c.share * 100, 1)} · ${countLabel(c.count)}`;
        },
      },
      series: [
        {
          type: 'pie',
          radius: ['62%', '88%'],
          avoidLabelOverlap: true,
          label: { show: false },
          itemStyle: { borderColor: theme.paper, borderWidth: 2, borderRadius: 4 },
          emphasis: { scaleSize: 4 },
          data: byCategory.map((c) => ({
            name: c.category.name,
            value: c.amount,
            itemStyle: { color: c.category.color },
          })),
        },
      ],
    }),
    [byCategory, total.amount, theme],
  );

  const listed = byCategory.slice(0, LIST_SIZE);
  const rest = byCategory.slice(LIST_SIZE);
  const restAmount = rest.reduce((sum, c) => sum + c.amount, 0);

  return (
    // Laid out by the card's own width, not the screen's: the list sits beside the donut whenever the card has room
    // (every desktop width), and under it only in a narrow card (phones).
    <Box sx={{ containerType: 'inline-size' }}>
      <Box
        sx={{
          display: 'grid',
          gap: 2,
          alignItems: 'center',
          gridTemplateColumns: 'minmax(0, 1fr)',
          '@container (min-width: 380px)': { gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 3fr)' },
        }}
      >
        <EChart
          option={option}
          height={height}
          ariaLabel="Spending by category"
          onSelect={
            categoryLink &&
            ((index) => {
              const c = byCategory[index];
              if (c) void navigate(categoryLink(c.category.id));
            })
          }
        />
        <Stack spacing={0.5} sx={{ minWidth: 0 }}>
          {listed.map((c) => {
            // Name on its own line (full width, so it rarely truncates); bar, amount and share under it.
            const row = (
              <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
                <CategoryAvatar category={c.category} size={32} />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="body2" noWrap sx={{ fontWeight: 500, lineHeight: 1.4 }}>
                    {c.category.name}
                  </Typography>
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                    <Box
                      sx={{
                        flex: 1,
                        minWidth: 24,
                        height: 4,
                        borderRadius: 2,
                        bgcolor: 'action.hover',
                        overflow: 'hidden',
                      }}
                    >
                      <Box sx={{ width: `${c.share * 100}%`, height: '100%', bgcolor: c.category.color }} />
                    </Box>
                    <Typography variant="caption" sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
                      {formatCurrency(c.amount)}
                    </Typography>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ width: 32, flexShrink: 0, textAlign: 'right' }}
                    >
                      {formatShare(c.share)}
                    </Typography>
                  </Stack>
                </Box>
              </Stack>
            );
            // Negative margin + equal padding: the hover background grows around the row, which stays aligned.
            const rowBox = { display: 'block', mx: -1, px: 1, py: 0.625, borderRadius: 1, textAlign: 'left' } as const;
            return categoryLink ? (
              <ButtonBase
                key={c.category.id}
                component={RouterLink}
                to={categoryLink(c.category.id)}
                sx={{ ...rowBox, '&:hover, &.Mui-focusVisible': { bgcolor: 'action.hover' } }}
              >
                {row}
              </ButtonBase>
            ) : (
              <Box key={c.category.id} sx={rowBox}>
                {row}
              </Box>
            );
          })}
          {rest.length > 0 && (
            <Typography variant="caption" color="text.secondary">
              +{rest.length} more {rest.length === 1 ? 'category' : 'categories'} · {formatCurrency(restAmount)}
            </Typography>
          )}
        </Stack>
      </Box>
    </Box>
  );
}
