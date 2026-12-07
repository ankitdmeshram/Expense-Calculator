import Avatar from '@mui/material/Avatar';
import { alpha } from '@mui/material/styles';
import type { AccountType } from '../types/account.types';
import { ACCOUNT_TYPES } from '../utils/accounts';

/** The account type's icon on a tint of its colour. */
export function AccountAvatar({ type, size = 40 }: { type: AccountType; size?: number }) {
  const { icon: Icon, color } = ACCOUNT_TYPES[type];
  return (
    <Avatar sx={{ width: size, height: size, bgcolor: alpha(color, 0.14), color }}>
      <Icon sx={{ fontSize: size * 0.55 }} />
    </Avatar>
  );
}
