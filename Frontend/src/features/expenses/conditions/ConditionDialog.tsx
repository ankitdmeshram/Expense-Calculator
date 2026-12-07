import { useState, type FormEvent } from 'react';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import InputAdornment from '@mui/material/InputAdornment';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import { CategoryAvatar, type CategoryRef } from '@/features/categories';
import { currencySymbol } from '@/shared/utils/formatCurrency';
import {
  CONDITION_FIELDS,
  conditionError,
  needsValue,
  opLabel,
  type Condition,
  type ConditionField,
  type ConditionOp,
} from './conditions';

const NEW_CONDITION: Condition = { field: 'amount', op: 'gt', value: '' };

interface ConditionDialogProps {
  open: boolean;
  /** The condition being edited; a new one when omitted. */
  condition?: Condition | null;
  categories: CategoryRef[];
  onCancel: () => void;
  onApply: (condition: Condition) => void;
}

/** Build one condition: field → operator → value (the input matches the field). */
export function ConditionDialog({ open, condition, categories, onCancel, onApply }: ConditionDialogProps) {
  const [draft, setDraft] = useState<Condition>(condition ?? NEW_CONDITION);
  const [submitted, setSubmitted] = useState(false);

  // Start from the given condition (or a fresh one) each time the dialog opens.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setDraft(condition ?? NEW_CONDITION);
      setSubmitted(false);
    }
  }

  const { field, op, value } = draft;
  const meta = CONDITION_FIELDS[field];
  const error = conditionError(draft);
  const showError = submitted ? error : null;

  const setField = (next: ConditionField) => setDraft({ field: next, op: CONDITION_FIELDS[next].ops[0]!, value: '' });
  const setOp = (next: ConditionOp) =>
    // Keep a typed value when it still fits (e.g. > to ≥); switching to/from "between" or "empty" clears it.
    setDraft((d) => ({
      ...d,
      op: next,
      value: !needsValue(next) || (next === 'between') !== (d.op === 'between') ? '' : d.value,
    }));
  const setValue = (next: string) => setDraft((d) => ({ ...d, value: next }));

  const apply = (e: FormEvent) => {
    e.preventDefault();
    e.stopPropagation(); // the dialog may sit inside another form
    setSubmitted(true);
    if (!error) onApply({ ...draft, value: meta.kind === 'text' ? value.trim() : value });
  };

  const rupee = { input: { startAdornment: <InputAdornment position="start">{currencySymbol()}</InputAdornment> } };
  const amountInput = (label: string, text: string, onChange: (v: string) => void, autoFocus = false) => (
    <TextField
      label={label}
      value={text}
      onChange={(e) => onChange(e.target.value.replace(/[^\d.]/g, ''))}
      inputMode="decimal"
      placeholder="0.00"
      error={!!showError}
      autoFocus={autoFocus}
      slotProps={rupee}
    />
  );

  let valueInput = null;
  if (needsValue(op)) {
    if (meta.kind === 'amount' && op === 'between') {
      const [lo = '', hi = ''] = value.split(',');
      valueInput = (
        <Stack direction="row" spacing={1.5}>
          {amountInput('From', lo, (v) => setValue(`${v},${hi}`), true)}
          {amountInput('To', hi, (v) => setValue(`${lo},${v}`))}
        </Stack>
      );
    } else if (meta.kind === 'amount') {
      valueInput = amountInput('Amount', value, setValue, true);
    } else if (meta.kind === 'categories') {
      const selected = value.split(',').filter(Boolean);
      valueInput = (
        <TextField
          select
          label="Categories"
          value={selected}
          error={!!showError}
          onChange={(e) => {
            const v = e.target.value as unknown as string[] | string;
            setValue((Array.isArray(v) ? v : v.split(',')).filter(Boolean).join(','));
          }}
          slotProps={{
            select: {
              multiple: true,
              renderValue: (ids) =>
                (ids as string[]).map((id) => categories.find((c) => c.id === id)?.name ?? id).join(', '),
              MenuProps: { slotProps: { paper: { sx: { maxHeight: 360 } } } },
            },
          }}
        >
          {categories.map((c) => (
            <MenuItem key={c.id} value={c.id} dense>
              <Checkbox size="small" checked={selected.includes(c.id)} sx={{ p: 0.5, mr: 1 }} />
              <ListItemIcon sx={{ minWidth: 36 }}>
                <CategoryAvatar category={c} size={24} />
              </ListItemIcon>
              <ListItemText primary={c.name} />
            </MenuItem>
          ))}
        </TextField>
      );
    } else {
      valueInput = (
        <TextField
          label="Text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={field === 'title' ? 'e.g. uber' : 'e.g. office'}
          error={!!showError}
          autoFocus
          slotProps={{ htmlInput: { maxLength: 100 } }}
        />
      );
    }
  }

  return (
    <Dialog open={open} onClose={onCancel} maxWidth="xs" fullWidth>
      <form onSubmit={apply} noValidate>
        <DialogTitle>{condition ? 'Edit filter' : 'Add filter'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <Stack direction="row" spacing={1.5}>
              <TextField
                select
                label="Field"
                value={field}
                onChange={(e) => setField(e.target.value as ConditionField)}
                sx={{ flex: 2 }}
              >
                {(Object.keys(CONDITION_FIELDS) as ConditionField[]).map((f) => (
                  <MenuItem key={f} value={f}>
                    {CONDITION_FIELDS[f].label}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                select
                label="Condition"
                value={op}
                onChange={(e) => setOp(e.target.value as ConditionOp)}
                sx={{ flex: 3 }}
              >
                {meta.ops.map((o) => (
                  <MenuItem key={o} value={o}>
                    {opLabel(field, o)}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>
            {valueInput}
          </Stack>
          {showError && (
            <Stack role="alert" sx={{ mt: 1, color: 'error.main', typography: 'body2' }}>
              {showError}
            </Stack>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onCancel}>Cancel</Button>
          <Button type="submit" variant="contained">
            {condition ? 'Save' : 'Add'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
