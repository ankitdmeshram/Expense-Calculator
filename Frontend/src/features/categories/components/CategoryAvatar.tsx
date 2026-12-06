import Avatar from '@mui/material/Avatar';
import { alpha } from '@mui/material/styles';
import { CategoryIcon } from './CategoryIcon';
import type { CategoryRef } from '../types/category.types';

/** The category's icon in a softly tinted circle. */
export function CategoryAvatar({ category, size = 40 }: { category: Pick<CategoryRef, 'icon' | 'color'>; size?: number }) {
  return (
    <Avatar sx={{ width: size, height: size, bgcolor: alpha(category.color, 0.16), color: category.color }}>
      <CategoryIcon icon={category.icon} fontSize={size < 32 ? 'small' : 'medium'} />
    </Avatar>
  );
}
