import { DEFAULT_CURRENCY, DEFAULT_LOCALE } from '@/shared/constants/app';

export function formatCurrency(amount: number, currency = DEFAULT_CURRENCY, locale = DEFAULT_LOCALE): string {
  return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(amount);
}
