import { useId } from 'react';
import Stack from '@mui/material/Stack';
import Typography, { type TypographyProps } from '@mui/material/Typography';

/** Brand colours of the mark; fixed (not theme tokens) so the logo looks the same everywhere. */
const BRAND_FROM = '#2E5BFF';
const BRAND_TO = '#7C4DFF';

/**
 * The app mark: a receipt with rising bars ("expenses" + "analysis") on a brand-gradient tile.
 * Same drawing as public/favicon.svg — change both together.
 */
export function LogoMark({ size = 32 }: { size?: number }) {
  const gradientId = useId(); // unique per instance, so several logos on one page don't clash
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false" style={{ flexShrink: 0 }}>
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={BRAND_FROM} />
          <stop offset="1" stopColor={BRAND_TO} />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${gradientId})`} />
      <path
        d="M18 14a3 3 0 0 1 3-3h22a3 3 0 0 1 3 3v39l-3.5-3-3.5 3-3.5-3-3.5 3-3.5-3-3.5 3-3.5-3-3.5 3z"
        fill="#fff"
      />
      <rect x="23" y="33" width="5" height="9" rx="1.5" fill={BRAND_FROM} fillOpacity={0.45} />
      <rect x="29.5" y="27" width="5" height="15" rx="1.5" fill={BRAND_FROM} fillOpacity={0.7} />
      <rect x="36" y="20" width="5" height="22" rx="1.5" fill="#5B4DFF" />
    </svg>
  );
}

interface LogoProps {
  /** Product name shown next to the mark. */
  name: string;
  /** Height of the mark in px. */
  size?: number;
  variant?: TypographyProps['variant'];
}

/** Mark + product name. */
export function Logo({ name, size = 32, variant = 'h6' }: LogoProps) {
  return (
    <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', minWidth: 0 }}>
      <LogoMark size={size} />
      <Typography variant={variant} component="span" noWrap sx={{ fontWeight: 700, letterSpacing: -0.3 }}>
        {name}
      </Typography>
    </Stack>
  );
}
