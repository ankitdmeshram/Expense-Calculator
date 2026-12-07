import { useState } from 'react';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import type { CategoryRef } from '@/features/categories';
import { ConditionDialog } from './ConditionDialog';
import { describeCondition, type Condition, type ConditionSet } from './conditions';

interface ConditionsBarProps {
  value: ConditionSet;
  onChange: (next: ConditionSet) => void;
  categories: CategoryRef[];
}

/**
 * The active filters: one chip per condition (tap to edit, ✕ to remove), match all/any, clear.
 * Renders nothing when there are none; conditions are added with FilterButton.
 */
export function ConditionsBar({ value, onChange, categories }: ConditionsBarProps) {
  const { conditions, match } = value;
  // The index of the condition being edited, or null.
  const [editing, setEditing] = useState<number | null>(null);

  const setConditions = (next: Condition[]) => onChange({ conditions: next, match });
  if (conditions.length === 0) return null;

  return (
    <Stack direction="row" useFlexGap sx={{ flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
      {conditions.length > 1 && (
        <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
          <Typography variant="caption" color="text.secondary">
            Match
          </Typography>
          <ToggleButtonGroup
            size="small"
            exclusive
            value={match}
            onChange={(_e, next: ConditionSet['match'] | null) => next && onChange({ conditions, match: next })}
            aria-label="Match all or any filter"
          >
            <ToggleButton value="all" sx={{ py: 0.25, px: 1 }}>
              All
            </ToggleButton>
            <ToggleButton value="any" sx={{ py: 0.25, px: 1 }}>
              Any
            </ToggleButton>
          </ToggleButtonGroup>
        </Stack>
      )}

      {conditions.map((c, i) => {
        const text = describeCondition(c, categories);
        return (
          <Chip
            key={`${i}-${c.field}-${c.op}-${c.value}`}
            label={text}
            color="primary"
            variant="outlined"
            onClick={() => setEditing(i)}
            onDelete={() => setConditions(conditions.filter((_, j) => j !== i))}
            aria-label={`Filter: ${text}. Click to edit`}
            sx={{ maxWidth: '100%' }}
          />
        );
      })}

      <Button size="small" color="inherit" onClick={() => onChange({ conditions: [], match: 'all' })}>
        Clear all
      </Button>

      <ConditionDialog
        open={editing !== null}
        condition={editing !== null ? conditions[editing] : null}
        categories={categories}
        onCancel={() => setEditing(null)}
        onApply={(condition) => {
          setConditions(conditions.map((c, j) => (j === editing ? condition : c)));
          setEditing(null);
        }}
      />
    </Stack>
  );
}
