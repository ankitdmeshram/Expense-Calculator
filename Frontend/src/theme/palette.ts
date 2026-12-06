import type { ColorSystemOptions } from '@mui/material/styles';

export const lightPalette: ColorSystemOptions['palette'] = {
  primary: { main: '#2E5BFF' },
  secondary: { main: '#7C4DFF' },
  success: { main: '#2E7D32' },
  error: { main: '#D32F2F' },
  background: { default: '#F5F7FB', paper: '#FFFFFF' },
};

export const darkPalette: ColorSystemOptions['palette'] = {
  primary: { main: '#7A9BFF' },
  secondary: { main: '#B39DFF' },
  success: { main: '#66BB6A' },
  error: { main: '#EF5350' },
  background: { default: '#0F1320', paper: '#171C2C' },
};
