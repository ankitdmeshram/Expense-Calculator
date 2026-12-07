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

/** Short form for chart axes and tight spaces: "₹1.5K", "₹25L", "₹1.2Cr" (en-IN); `digits` after the point. */
export function formatCompactCurrency(
  amount: number,
  currency = DEFAULT_CURRENCY,
  locale = DEFAULT_LOCALE,
  digits = 1,
): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    notation: 'compact',
    maximumFractionDigits: digits,
  }).format(amount);
}

/** Rounded to whole units, for tight spaces: "₹11,836". */
export function formatWholeCurrency(amount: number, currency = DEFAULT_CURRENCY, locale = DEFAULT_LOCALE): string {
  return new Intl.NumberFormat(locale, { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount);
}
