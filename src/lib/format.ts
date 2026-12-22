function localeForCurrency(currencyCode: string) {
  if (currencyCode === 'INR') return 'en-IN'
  if (currencyCode === 'EUR') return 'en-IE'
  if (currencyCode === 'GBP') return 'en-GB'
  return 'en-US'
}

export function formatCurrency(
  value: number,
  opts: { currency: string; compact?: boolean },
) {
  const currencyCode = opts.currency.toUpperCase()
  return new Intl.NumberFormat(localeForCurrency(currencyCode), {
    style: 'currency',
    currency: currencyCode,
    notation: opts.compact ? 'compact' : 'standard',
    maximumFractionDigits: opts.compact ? 1 : 2,
  }).format(value)
}
