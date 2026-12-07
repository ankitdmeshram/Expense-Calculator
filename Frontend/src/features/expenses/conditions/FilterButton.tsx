import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import FilterListIcon from '@mui/icons-material/FilterList';
import type { CategoryRef } from '@/features/categories';
import { ConditionDialog } from './ConditionDialog';
import { MAX_CONDITIONS, type ConditionSet } from './conditions';

interface FilterButtonProps {
  value: ConditionSet;
  onChange: (next: ConditionSet) => void;
  categories: CategoryRef[];
  /** Icon only on phones, where the toolbar is tight. */
  compactOnPhone?: boolean;
}

/**
 * The toolbar's "Filter" button: adds a condition. It sits next to the other controls (same height as
 * a small field) and shows how many filters are on; the chips themselves are in ConditionsBar.
 */
export function FilterButton({ value, onChange, categories, compactOnPhone = false }: FilterButtonProps) {
  const [open, setOpen] = useState(false);
  const count = value.conditions.length;
  const full = count >= MAX_CONDITIONS;
  const label = count ? `Filters (${count})` : 'Filter';
  const active = count > 0;

  const badge = active && (
    <Box
      component="span"
      sx={{
        ml: 0.75,
        minWidth: 20,
        height: 20,
        px: 0.5,
        borderRadius: 10,
        bgcolor: 'primary.main',
        color: 'primary.contrastText',
        fontSize: 12,
        lineHeight: '20px',
        textAlign: 'center',
      }}
    >
      {count}
    </Box>
  );

  // Same outline as the select next to it; blue once filters are on.
  const look = {
    height: 40,
    flexShrink: 0,
    borderColor: active ? 'primary.main' : 'divider',
    color: active ? 'primary.main' : 'text.primary',
    bgcolor: 'background.paper',
    '&:hover': { borderColor: active ? 'primary.main' : 'text.primary', bgcolor: 'background.paper' },
  } as const;

  return (
    <>
      {/* Phones: icon only. Its wrapper (needed for a tooltip on a disabled button) is what's hidden
          from "sm" up, so it doesn't leave an empty gap in the toolbar. */}
      {compactOnPhone && (
        <Tooltip title={full ? `At most ${MAX_CONDITIONS} filters` : label}>
          <Box component="span" sx={{ display: { xs: 'inline-flex', sm: 'none' } }}>
            <IconButton
              aria-label={label}
              onClick={() => setOpen(true)}
              disabled={full}
              sx={{ ...look, width: 40, border: 1, borderRadius: 1 }}
            >
              <FilterListIcon fontSize="small" />
              {active && (
                <Box
                  component="span"
                  sx={{
                    position: 'absolute',
                    top: -6,
                    right: -6,
                    minWidth: 18,
                    height: 18,
                    borderRadius: 9,
                    bgcolor: 'primary.main',
                    color: 'primary.contrastText',
                    fontSize: 11,
                    lineHeight: '18px',
                  }}
                >
                  {count}
                </Box>
              )}
            </IconButton>
          </Box>
        </Tooltip>
      )}
      <Button
        variant="outlined"
        startIcon={<FilterListIcon />}
        onClick={() => setOpen(true)}
        disabled={full}
        title={full ? `At most ${MAX_CONDITIONS} filters` : undefined}
        aria-label={label}
        sx={{ ...look, display: compactOnPhone ? { xs: 'none', sm: 'inline-flex' } : 'inline-flex' }}
      >
        Filter
        {badge}
      </Button>

      <ConditionDialog
        open={open}
        categories={categories}
        onCancel={() => setOpen(false)}
        onApply={(condition) => {
          onChange({ ...value, conditions: [...value.conditions, condition] });
          setOpen(false);
        }}
      />
    </>
  );
}
