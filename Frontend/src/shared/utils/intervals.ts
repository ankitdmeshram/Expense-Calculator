/** How often something recurring is due (subscriptions, bills), in the forms' menus and on the pages. */
export const INTERVAL_OPTIONS = [
  { months: 1, label: 'Monthly' },
  { months: 2, label: 'Every 2 months' },
  { months: 3, label: 'Quarterly' },
  { months: 4, label: 'Every 4 months' },
  { months: 6, label: 'Every 6 months' },
  { months: 12, label: 'Yearly' },
  { months: 24, label: 'Every 2 years' },
  { months: 36, label: 'Every 3 years' },
];

export const intervalLabel = (months: number) =>
  INTERVAL_OPTIONS.find((o) => o.months === months)?.label ?? `Every ${months} months`;

/** "/mo", "/yr", "/3 mo" after an amount. */
export const perInterval = (months: number) => (months === 1 ? '/mo' : months === 12 ? '/yr' : `/${months} mo`);
