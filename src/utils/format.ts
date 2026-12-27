/**
 * Rupees, grouped the Indian way (₹12,34,567) whatever the phone's language. Shows paise only when
 * there are some, unless `decimals` is set.
 */
export function formatCurrency(amount: number, decimals?: number) {
  decimals ??= Number.isInteger(Math.round(amount * 100) / 100) ? 0 : 2;
  return `${amount < 0 ? '−' : ''}₹${Math.abs(amount).toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

/** Short and without the rupee sign, for charts: 950, 28.8K, 1.2L, 3Cr. */
export function formatShortAmount(amount: number) {
  const [size, unit] =
    amount >= 1e7
      ? [1e7, 'Cr']
      : amount >= 1e5
        ? [1e5, 'L']
        : amount >= 1000
          ? [1000, 'K']
          : [1, ''];
  const step = unit ? 10 : 1;
  // Rounded from the whole amount, as 3.65 is stored as slightly less than that.
  return `${Math.round((amount * step) / size) / step}${unit}`;
}
