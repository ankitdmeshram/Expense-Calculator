import Avatar from '@mui/material/Avatar';
import { alpha } from '@mui/material/styles';
import { INCOME_SOURCES } from '../constants/sources';
import type { IncomeSource } from '../types/income.types';

/** The source's icon on a tinted circle. */
export function IncomeSourceAvatar({ source, size = 36 }: { source: IncomeSource; size?: number }) {
  const { icon: Icon, color } = INCOME_SOURCES[source];
  return (
    <Avatar sx={{ width: size, height: size, bgcolor: alpha(color, 0.16), color }}>
      <Icon sx={{ fontSize: size * 0.55 }} />
    </Avatar>
  );
}
