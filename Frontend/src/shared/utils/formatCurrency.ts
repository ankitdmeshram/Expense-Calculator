import { DEFAULT_CURRENCY, DEFAULT_LOCALE } from '@/shared/constants/app';

/** "₹" for the default currency. */
export function currencySymbol(currency = DEFAULT_CURRENCY, locale = DEFAULT_LOCALE): string {
  return (
    new Intl.NumberFormat(locale, { style: 'currency', currency }).formatToParts(0).find((p) => p.type === 'currency')
      ?.value ?? currency
  );
}

export function formatCurrency(amount: number, currency = DEFAULT_CURRENCY, locale = DEFAULT_LOCALE): string {
  return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(amount);
}
