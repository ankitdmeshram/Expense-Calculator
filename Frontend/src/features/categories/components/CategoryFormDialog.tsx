import { useEffect, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import FormHelperText from '@mui/material/FormHelperText';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { alpha, useTheme } from '@mui/material/styles';
import CheckIcon from '@mui/icons-material/Check';
import { getErrorMessage } from '@/shared/utils/getErrorMessage';
import { CATEGORY_COLORS, CATEGORY_ICON_KEYS, CATEGORY_ICONS, isCategoryIconKey } from '../constants/icons';
import { categoryFormSchema, type CategoryFormValues } from '../schemas/category.schemas';
import { categoryService } from '../services/categoryService';
import type { Category } from '../types/category.types';
import { CategoryAvatar } from './CategoryAvatar';

interface CategoryFormDialogProps {
  open: boolean;
  /** The category to edit; leave out (or null) to create a new one. */
  category?: Category | null;
  /** Pre-fills the name when creating (e.g. typed in another form). */
  initialName?: string;
  onClose: () => void;
  onSaved: (category: Category) => void;
}

const toFormValues = (category?: Category | null, initialName = ''): CategoryFormValues =>
  category
    ? {
        name: category.name,
        icon: isCategoryIconKey(category.icon) ? category.icon : 'category',
        color: category.color,
      }
    : { name: initialName, icon: 'category', color: CATEGORY_COLORS[5] };

/** Create or edit one of your categories: name, icon and colour, with a live preview. */
export function CategoryFormDialog({ open, category, initialName, onClose, onSaved }: CategoryFormDialogProps) {
  const isEdit = !!category;
  const fullScreen = useMediaQuery(useTheme().breakpoints.down('sm'));
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: toFormValues(category, initialName),
  });
  const [name, icon, color] = useWatch({ control, name: ['name', 'icon', 'color'] });

  // Fill the form each time the dialog opens.
  useEffect(() => {
    if (open) reset(toFormValues(category, initialName));
  }, [open, category, initialName, reset]);

  const close = () => {
    if (isSubmitting) return;
    setServerError(null);
    onClose();
  };

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    try {
      onSaved(category ? await categoryService.update(category.id, values) : await categoryService.create(values));
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  });

  return (
    <Dialog open={open} onClose={close} fullScreen={fullScreen} maxWidth="xs" fullWidth>
      {/* stopPropagation: this dialog can open from inside another form (the expense form). */}
      <form
        onSubmit={(e) => {
          e.stopPropagation();
          void onSubmit(e);
        }}
        noValidate
      >
        <DialogTitle>{isEdit ? 'Edit category' : 'New category'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ pt: 1 }}>
            {serverError && <Alert severity="error">{serverError}</Alert>}

            <Stack direction="row" spacing={2} sx={{ alignItems: 'flex-start' }}>
              <Box sx={{ pt: 0.75 }}>
                <CategoryAvatar category={{ icon, color }} />
              </Box>
              <TextField
                label="Name"
                placeholder="e.g. Pets"
                autoFocus
                fullWidth
                {...register('name')}
                error={!!errors.name}
                helperText={errors.name?.message ?? `${name.trim().length}/50`}
                slotProps={{ htmlInput: { maxLength: 50, autoComplete: 'off' } }}
              />
            </Stack>

            <Box>
              <Typography variant="subtitle2" gutterBottom>
                Icon
              </Typography>
              <Controller
                name="icon"
                control={control}
                render={({ field }) => (
                  <Box
                    role="radiogroup"
                    aria-label="Icon"
                    sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(40px, 1fr))', gap: 0.5 }}
                  >
                    {CATEGORY_ICON_KEYS.map((key) => {
                      const { label, icon: Icon } = CATEGORY_ICONS[key];
                      const selected = field.value === key;
                      return (
                        <Tooltip key={key} title={label}>
                          <IconButton
                            role="radio"
                            aria-checked={selected}
                            aria-label={label}
                            onClick={() => field.onChange(key)}
                            sx={{
                              borderRadius: 2,
                              color: selected ? color : 'text.secondary',
                              bgcolor: selected ? alpha(color, 0.16) : 'transparent',
                              outline: selected ? `2px solid ${color}` : 'none',
                            }}
                          >
                            <Icon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      );
                    })}
                  </Box>
                )}
              />
              {errors.icon && <FormHelperText error>{errors.icon.message}</FormHelperText>}
            </Box>

            <Box>
              <Typography variant="subtitle2" gutterBottom>
                Colour
              </Typography>
              <Controller
                name="color"
                control={control}
                render={({ field }) => (
                  <Stack
                    direction="row"
                    role="radiogroup"
                    aria-label="Colour"
                    sx={{ flexWrap: 'wrap', gap: 1 }}
                  >
                    {CATEGORY_COLORS.map((swatch) => {
                      const selected = field.value.toLowerCase() === swatch;
                      return (
                        <IconButton
                          key={swatch}
                          role="radio"
                          aria-checked={selected}
                          aria-label={swatch}
                          onClick={() => field.onChange(swatch)}
                          sx={{
                            width: 30,
                            height: 30,
                            bgcolor: swatch,
                            color: '#fff',
                            '&:hover': { bgcolor: swatch, opacity: 0.85 },
                            outline: selected ? `2px solid ${swatch}` : 'none',
                            outlineOffset: 2,
                          }}
                        >
                          {selected && <CheckIcon sx={{ fontSize: 18 }} />}
                        </IconButton>
                      );
                    })}
                  </Stack>
                )}
              />
              {errors.color && <FormHelperText error>{errors.color.message}</FormHelperText>}
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={close} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" loading={isSubmitting}>
            {isEdit ? 'Save changes' : 'Create category'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
