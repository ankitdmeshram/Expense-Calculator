import Chip from '@mui/material/Chip';
import { CategoryIcon } from './CategoryIcon';
import type { CategoryRef } from '../types/category.types';

/** A category as a small outlined chip, icon tinted with the category's colour. */
export function CategoryChip({ category }: { category: CategoryRef }) {
  return (
    <Chip
      icon={<CategoryIcon icon={category.icon} style={{ color: category.color }} />}
      label={category.name}
      size="small"
      variant="outlined"
      sx={{ borderColor: category.color, maxWidth: 180 }}
    />
  );
}
