import type { Components, Theme } from '@mui/material/styles';

/** Global component overrides — keep app-wide look & feel here, not in components. */
export const components: Components<Theme> = {
  MuiButton: {
    defaultProps: { disableElevation: true },
  },
  MuiCard: {
    defaultProps: { variant: 'outlined' },
  },
  MuiTextField: {
    defaultProps: { size: 'small', fullWidth: true },
  },
};
