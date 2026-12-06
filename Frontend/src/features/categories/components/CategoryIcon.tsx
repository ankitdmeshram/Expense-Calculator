import { createElement } from 'react';
import type { SvgIconProps } from '@mui/material/SvgIcon';
import { getCategoryIcon } from '../constants/icons';

/** Draws a category's icon by key (unknown keys get the generic icon). */
export function CategoryIcon({ icon, ...props }: { icon: string } & SvgIconProps) {
  // The components come from a fixed map, so this never creates a new component type during render.
  return createElement(getCategoryIcon(icon), props);
}
